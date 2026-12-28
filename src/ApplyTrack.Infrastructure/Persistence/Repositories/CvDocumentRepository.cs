using System.Linq.Expressions;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Application.Features.CvDocuments;
using ApplyTrack.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace ApplyTrack.Infrastructure.Persistence.Repositories;

/// <summary>EF Core implementation of <see cref="ICvDocumentRepository"/>.</summary>
internal sealed class CvDocumentRepository(AppDbContext dbContext) : ICvDocumentRepository
{
    public Task<CvProfile?> FindProfileAsync(Guid userId, CancellationToken cancellationToken = default) =>
        dbContext.CvProfiles.SingleOrDefaultAsync(p => p.UserId == userId, cancellationToken);

    public void Add(CvProfile profile) => dbContext.CvProfiles.Add(profile);

    public Task<CvDocument?> FindAsync(Guid userId, Guid documentId, CancellationToken cancellationToken = default) =>
        dbContext.CvDocuments.SingleOrDefaultAsync(d => d.Id == documentId && d.UserId == userId, cancellationToken);

    public Task<CvDocument?> FindForVersionAsync(Guid userId, Guid cvVersionId, CancellationToken cancellationToken = default) =>
        dbContext.CvDocuments.SingleOrDefaultAsync(d => d.CvVersionId == cvVersionId && d.UserId == userId, cancellationToken);

    public Task<CvDocument?> FindForApplicationAsync(Guid userId, Guid applicationId, CancellationToken cancellationToken = default) =>
        dbContext.CvDocuments.SingleOrDefaultAsync(d => d.JobApplicationId == applicationId && d.UserId == userId, cancellationToken);

    public async Task<IReadOnlyDictionary<Guid, CvDocumentSummary>> ListForVersionsAsync(Guid userId, CancellationToken cancellationToken = default) =>
        (await ReadHeadsAsync(d => d.UserId == userId && d.CvVersionId != null, cancellationToken))
            .ToDictionary(h => h.CvVersionId!.Value, h => h.ToSummary(isLocked: false));

    public async Task<CvDocumentSummary?> SummaryForApplicationAsync(JobApplication application, CancellationToken cancellationToken = default)
    {
        var head = (await ReadHeadsAsync(d => d.UserId == application.UserId && d.JobApplicationId == application.Id, cancellationToken)).SingleOrDefault();
        return head?.ToSummary(application.SentChangeId is { } sent && head.UnlockedFor != sent);
    }

    public async Task<IReadOnlySet<Guid>> ListApplicationsWithCvAsync(Guid userId, CancellationToken cancellationToken = default) =>
        await dbContext.CvDocuments
            .Where(d => d.UserId == userId && d.JobApplicationId != null)
            .Select(d => d.JobApplicationId!.Value)
            .ToHashSetAsync(cancellationToken);

    public void Add(CvDocument document) => dbContext.CvDocuments.Add(document);

    public void Remove(CvDocument document) => dbContext.CvDocuments.Remove(document);

    public Task<CvFile?> FindFileAsync(Guid userId, Guid fileId, CancellationToken cancellationToken = default) =>
        dbContext.CvFiles.AsNoTracking().SingleOrDefaultAsync(f => f.Id == fileId && f.UserId == userId, cancellationToken);

    public void Add(CvFile file) => dbContext.CvFiles.Add(file);

    public Task<long> CountBytesAsync(Guid userId, CancellationToken cancellationToken = default) =>
        dbContext.CvFiles.Where(f => f.UserId == userId).SumAsync(f => (long)f.Size, cancellationToken);

    public Task DeleteUnusedFilesAsync(Guid userId, CancellationToken cancellationToken = default) =>
        dbContext.CvFiles
            .Where(f => f.UserId == userId && !dbContext.CvDocuments.Any(d => d.FileId == f.Id || d.PhotoFileId == f.Id))
            .ExecuteDeleteAsync(cancellationToken);

    public Task SaveChangesAsync(CancellationToken cancellationToken = default) => dbContext.SaveChangesAsync(cancellationToken);

    private Task<List<Head>> ReadHeadsAsync(Expression<Func<CvDocument, bool>> filter, CancellationToken cancellationToken) =>
        dbContext.CvDocuments
            .Where(filter)
            .Select(d => new Head(
                d.Id,
                d.CvVersionId,
                dbContext.CvFiles.Where(f => f.Id == d.FileId).Select(f => f.Name).FirstOrDefault(),
                dbContext.CvFiles.Where(f => f.Id == d.FileId).Select(f => (int?)f.Size).FirstOrDefault(),
                d.StartedFrom,
                d.UnlockedFor,
                d.UpdatedAtUtc))
            .ToListAsync(cancellationToken);

    /// <summary>A CV without its content, which can be long.</summary>
    private sealed record Head(Guid Id, Guid? CvVersionId, string? FileName, int? FileSize, string? StartedFrom, Guid? UnlockedFor, DateTime UpdatedAtUtc)
    {
        public CvDocumentSummary ToSummary(bool isLocked) => new(Id, FileName, FileSize, StartedFrom, isLocked, UpdatedAtUtc);
    }
}
