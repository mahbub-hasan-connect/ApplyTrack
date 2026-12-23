using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace ApplyTrack.Infrastructure.Persistence.Repositories;

/// <summary>EF Core implementation of <see cref="IJobApplicationRepository"/>.</summary>
internal sealed class JobApplicationRepository(AppDbContext dbContext) : IJobApplicationRepository
{
    public Task<JobApplication?> FindAsync(Guid userId, Guid applicationId, CancellationToken cancellationToken = default) =>
        WithChildren().SingleOrDefaultAsync(a => a.Id == applicationId && a.UserId == userId, cancellationToken);

    public Task<JobApplication?> FindByInterviewAsync(Guid userId, Guid interviewId, CancellationToken cancellationToken = default) =>
        WithChildren().SingleOrDefaultAsync(
            a => a.UserId == userId && dbContext.Interviews.Any(i => i.Id == interviewId && i.JobApplicationId == a.Id),
            cancellationToken);

    public Task<JobApplication?> FindByFollowUpAsync(Guid userId, Guid followUpId, CancellationToken cancellationToken = default) =>
        WithChildren().SingleOrDefaultAsync(
            a => a.UserId == userId && dbContext.FollowUps.Any(f => f.Id == followUpId && f.JobApplicationId == a.Id),
            cancellationToken);

    public async Task<(IReadOnlyList<JobApplication> Items, int Total, IReadOnlyList<RoleAreaCount> RoleAreas)> ListAsync(
        Guid userId,
        ApplicationListQuery query,
        CancellationToken cancellationToken = default)
    {
        var matches = Filter(dbContext.JobApplications, userId, query);
        var total = await matches.CountAsync(cancellationToken);
        var items = await Sort(matches, query.Sort, query.Dir == SortDirection.Desc)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync(cancellationToken);

        // Counted without the filter on the kind of work, so the other kinds stay visible to choose.
        var counts = await Filter(dbContext.JobApplications, userId, query with { RoleArea = [] })
            .GroupBy(a => a.RoleArea)
            .Select(g => new { Area = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);
        return (items, total, counts.OrderBy(c => c.Area).Select(c => new RoleAreaCount(c.Area, c.Count)).ToList());
    }

    public async Task<IReadOnlyList<JobApplication>> ListMatchingAsync(
        Guid userId,
        ApplicationListQuery query,
        CancellationToken cancellationToken = default) =>
        await Sort(Filter(WithChildren(), userId, query), query.Sort, query.Dir == SortDirection.Desc).ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<JobApplication>> ListAllAsync(Guid userId, CancellationToken cancellationToken = default) =>
        await WithChildren()
            .AsNoTracking()
            .Where(a => a.UserId == userId)
            .ToListAsync(cancellationToken);

    public void Add(JobApplication application) => dbContext.JobApplications.Add(application);

    public void Remove(JobApplication application) => dbContext.JobApplications.Remove(application);

    public Task SaveChangesAsync(CancellationToken cancellationToken = default) =>
        dbContext.SaveChangesAsync(cancellationToken);

    /// <summary>One query per child table. A single joined query would repeat every row of one table for every row of the other.</summary>
    private IQueryable<JobApplication> WithChildren() =>
        dbContext.JobApplications.Include("_timeline").Include("_interviews").Include("_followUps").Include(a => a.Offer).AsSplitQuery();

    private static IQueryable<JobApplication> Filter(IQueryable<JobApplication> source, Guid userId, ApplicationListQuery query)
    {
        var rows = source.AsNoTracking().Where(a => a.UserId == userId);

        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var text = query.Q.Trim();
            rows = rows.Where(a =>
                a.Company.Contains(text)
                || a.Role.Contains(text)
                || (a.Location != null && a.Location.Contains(text))
                || (a.Notes != null && a.Notes.Contains(text)));
        }

        if (query.Status.Length > 0)
        {
            rows = rows.Where(a => query.Status.Contains(a.Status));
        }

        if (query.Source.Length > 0)
        {
            rows = rows.Where(a => query.Source.Contains(a.Source));
        }

        if (query.JobType.Length > 0)
        {
            rows = rows.Where(a => a.JobType != null && query.JobType.Contains(a.JobType.Value));
        }

        if (query.WorkModel.Length > 0)
        {
            rows = rows.Where(a => a.WorkModel != null && query.WorkModel.Contains(a.WorkModel.Value));
        }

        if (query.RoleArea.Length > 0)
        {
            rows = rows.Where(a => query.RoleArea.Contains(a.RoleArea));
        }

        if (query.CvVersionId is { } cvVersionId)
        {
            rows = rows.Where(a => a.CvVersionId == cvVersionId);
        }

        return rows;
    }

    private static IQueryable<JobApplication> Sort(IQueryable<JobApplication> rows, ApplicationSort sort, bool descending)
    {
        var sorted = sort switch
        {
            // Rows without a date come last in both directions.
            ApplicationSort.Applied => descending
                ? rows.OrderBy(a => a.AppliedOn == null).ThenByDescending(a => a.AppliedOn)
                : rows.OrderBy(a => a.AppliedOn == null).ThenBy(a => a.AppliedOn),
            ApplicationSort.Deadline => descending
                ? rows.OrderBy(a => a.DeadlineOn == null).ThenByDescending(a => a.DeadlineOn)
                : rows.OrderBy(a => a.DeadlineOn == null).ThenBy(a => a.DeadlineOn),
            ApplicationSort.Company => descending
                ? rows.OrderByDescending(a => a.Company)
                : rows.OrderBy(a => a.Company),
            ApplicationSort.Status => SortByStatus(rows, descending),
            ApplicationSort.Role => descending
                ? rows.OrderByDescending(a => a.Role)
                : rows.OrderBy(a => a.Role),
            // Amounts in different currencies are never compared, so each currency is sorted on its own.
            ApplicationSort.Salary => descending
                ? rows.OrderBy(a => a.SalaryMax == null && a.SalaryMin == null).ThenBy(a => a.Currency).ThenByDescending(a => a.SalaryMax ?? a.SalaryMin)
                : rows.OrderBy(a => a.SalaryMax == null && a.SalaryMin == null).ThenBy(a => a.Currency).ThenBy(a => a.SalaryMax ?? a.SalaryMin),
            ApplicationSort.Added => descending
                ? rows.OrderByDescending(a => a.CreatedAtUtc)
                : rows.OrderBy(a => a.CreatedAtUtc),
            _ => descending
                ? rows.OrderByDescending(a => a.UpdatedAtUtc)
                : rows.OrderBy(a => a.UpdatedAtUtc)
        };

        // A fixed last rule keeps pages stable when many rows have the same value.
        return sorted.ThenByDescending(a => a.UpdatedAtUtc).ThenBy(a => a.Id);
    }

    /// <summary>The status is stored as text, so give each one its board position instead of sorting by letter.</summary>
    private static IOrderedQueryable<JobApplication> SortByStatus(IQueryable<JobApplication> rows, bool descending)
    {
        System.Linq.Expressions.Expression<Func<JobApplication, int>> position = a =>
            a.Status == ApplicationStatus.Saved ? 0
            : a.Status == ApplicationStatus.Applied ? 1
            : a.Status == ApplicationStatus.Assessment ? 2
            : a.Status == ApplicationStatus.Interview ? 3
            : a.Status == ApplicationStatus.Offer ? 4
            : a.Status == ApplicationStatus.Rejected ? 5
            : 6;
        return descending ? rows.OrderByDescending(position) : rows.OrderBy(position);
    }
}
