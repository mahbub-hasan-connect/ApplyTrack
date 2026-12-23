using ApplyTrack.Application.Common;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Enums;
using ApplyTrack.Domain.Services;

namespace ApplyTrack.Application.Features.Dashboard;

/// <summary>Numbers and to-do items over all applications of the user.</summary>
/// <param name="applications">Stored applications.</param>
/// <param name="timeProvider">Source of the current time.</param>
public sealed class DashboardService(IJobApplicationRepository applications, TimeProvider timeProvider)
{
    /// <summary>The dashboard.</summary>
    public async Task<DashboardResponse> GetDashboardAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var all = await applications.ListAllAsync(userId, cancellationToken);
        var today = LocalTime.Today(timeProvider);

        return new DashboardResponse(
            all.Count,
            all.Count(a => a.Status != ApplicationStatus.Saved && !a.IsClosed),
            ApplicationMetrics.From(all),
            Enum.GetValues<ApplicationStatus>().Select(status => new StatusCount(status, all.Count(a => a.Status == status))).ToList(),
            ApplicationMetrics.PerWeek(all, today).Select(week => new WeekCount(week.StartsOn, week.Count)).ToList(),
            WhatToDo.From(all, today));
    }

    /// <summary>The insights page.</summary>
    public async Task<InsightsResponse> GetInsightsAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var all = await applications.ListAllAsync(userId, cancellationToken);
        return new InsightsResponse(
            ApplicationMetrics.From(all),
            ApplicationMetrics.BySource(all).Select(row => new SourceMetrics(row.Source, row.Metrics)).ToList());
    }
}
