using ApplyTrack.Domain.Enums;
using ApplyTrack.Domain.Services;

namespace ApplyTrack.Application.Features.Dashboard;

// Response shapes for the dashboard and insights endpoints.

/// <summary>Everything the dashboard shows.</summary>
/// <param name="Total">All applications, any status.</param>
/// <param name="Active">Applications that are sent and still open.</param>
/// <param name="Metrics">Submitted, responded and the rates.</param>
/// <param name="Statuses">Applications per current status, all seven, also the empty ones.</param>
/// <param name="Weeks">Submitted applications per week, oldest first.</param>
/// <param name="ToDo">The "What to do" panel.</param>
/// <param name="Recent">The applications that changed last, newest first.</param>
public sealed record DashboardResponse(
    int Total,
    int Active,
    ApplicationMetrics Metrics,
    IReadOnlyList<StatusCount> Statuses,
    IReadOnlyList<WeekCount> Weeks,
    WhatToDo ToDo,
    IReadOnlyList<RecentApplication> Recent);

/// <summary>One line of "Recent applications".</summary>
/// <param name="Id">Application id.</param>
/// <param name="Company">Company name.</param>
/// <param name="Role">Job title.</param>
/// <param name="Status">Current status.</param>
/// <param name="AppliedOn">Apply date.</param>
/// <param name="DeadlineOn">Last day to apply.</param>
public sealed record RecentApplication(Guid Id, string Company, string Role, ApplicationStatus Status, DateOnly? AppliedOn, DateOnly? DeadlineOn);

/// <summary>How many applications have a status now.</summary>
/// <param name="Status">The status.</param>
/// <param name="Count">Number of applications.</param>
public sealed record StatusCount(ApplicationStatus Status, int Count);

/// <summary>How many applications were sent in a week.</summary>
/// <param name="StartsOn">The Sunday the week starts on.</param>
/// <param name="Count">Number of applications.</param>
public sealed record WeekCount(DateOnly StartsOn, int Count);

/// <summary>Everything the insights page shows.</summary>
/// <param name="Overall">Numbers for all applications.</param>
/// <param name="Sources">The same numbers per source, the best response rate first.</param>
public sealed record InsightsResponse(ApplicationMetrics Overall, IReadOnlyList<SourceMetrics> Sources);

/// <summary>The numbers of one source.</summary>
/// <param name="Source">Where the jobs were found.</param>
/// <param name="Metrics">Its numbers.</param>
public sealed record SourceMetrics(JobSource Source, ApplicationMetrics Metrics);
