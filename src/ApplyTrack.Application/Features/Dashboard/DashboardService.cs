using ApplyTrack.Application.Common;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;
using ApplyTrack.Domain.Services;

namespace ApplyTrack.Application.Features.Dashboard;

/// <summary>Numbers and to-do items over all applications of the user.</summary>
/// <param name="applications">Stored applications.</param>
/// <param name="timeProvider">Source of the current time.</param>
public sealed class DashboardService(IJobApplicationRepository applications, TimeProvider timeProvider)
{
    private const int DaysToWait = 14;

    /// <summary>The dashboard.</summary>
    public async Task<DashboardResponse> GetDashboardAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var all = await applications.ListAllAsync(userId, cancellationToken);
        var today = LocalTime.Today(timeProvider);

        return new DashboardResponse(
            all.Count,
            all.Count(a => a.Status != ApplicationStatus.Saved && !a.IsClosed),
            ApplicationMetrics.From(all),
            CountByStatus(all),
            PerWeek(all, today),
            WhatToDo.From(all, today));
    }

    /// <summary>The insights page.</summary>
    public async Task<InsightsResponse> GetInsightsAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var all = await applications.ListAllAsync(userId, cancellationToken);
        var today = LocalTime.Today(timeProvider);

        return new InsightsResponse(
            all.Count,
            CountByStatus(all),
            all.Count(a => a.Status == ApplicationStatus.Rejected && ApplicationMetrics.ReachedInterview(a)),
            all.Where(a => a.Status == ApplicationStatus.Applied && a.AppliedOn < today.AddDays(-DaysToWait)).OrderBy(a => a.AppliedOn).Select(a => a.Id).ToList(),
            ApplicationMetrics.UsualDaysToAnswer(all),
            PerWeek(all, today),
            ApplicationMetrics.From(all),
            ApplicationMetrics.BySource(all).Select(row => new SourceMetrics(row.Source, row.Metrics)).ToList());
    }

    private static List<StatusCount> CountByStatus(IReadOnlyList<JobApplication> all) =>
        Enum.GetValues<ApplicationStatus>().Select(status => new StatusCount(status, all.Count(a => a.Status == status))).ToList();

    private static IReadOnlyList<WeekNumbers> PerWeek(IReadOnlyList<JobApplication> all, DateOnly today) =>
        ApplicationMetrics.PerWeek(all, a => LocalTime.ToLocalDate(a.CreatedAtUtc), today);
}
