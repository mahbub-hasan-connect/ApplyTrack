using ApplyTrack.Domain.Enums;
using ApplyTrack.Domain.Services;

namespace ApplyTrack.Application.Features.Dashboard;

// Response shapes for the dashboard and insights endpoints.

/// <summary>Everything the dashboard shows.</summary>
/// <param name="Total">All applications, any status.</param>
/// <param name="Active">Applications that are sent and still open.</param>
/// <param name="Metrics">Submitted, responded and the rates.</param>
/// <param name="Statuses">Applications per current status, all seven, also the empty ones.</param>
/// <param name="Weeks">What happened in each week, oldest first.</param>
/// <param name="ToDo">The "What to do" panel.</param>
public sealed record DashboardResponse(
    int Total,
    int Active,
    ApplicationMetrics Metrics,
    IReadOnlyList<StatusCount> Statuses,
    IReadOnlyList<WeekNumbers> Weeks,
    WhatToDo ToDo);

/// <summary>How many applications have a status now.</summary>
/// <param name="Status">The status.</param>
/// <param name="Count">Number of applications.</param>
public sealed record StatusCount(ApplicationStatus Status, int Count);

/// <summary>Everything the insights page shows.</summary>
/// <param name="Total">All applications, any status.</param>
/// <param name="Statuses">Applications per current status, all seven, also the empty ones.</param>
/// <param name="RejectedAfterInterview">How many of the rejected ones came to an interview first.</param>
/// <param name="Waiting">Applications sent more than 14 days ago that got no answer, the oldest first.</param>
/// <param name="UsualDaysToAnswer">Days between applying and the first answer, the middle one of all answers.</param>
/// <param name="Weeks">What happened in each week, oldest first.</param>
/// <param name="Overall">Numbers for all applications.</param>
/// <param name="Sources">The same numbers per source, the best response rate first.</param>
public sealed record InsightsResponse(
    int Total,
    IReadOnlyList<StatusCount> Statuses,
    int RejectedAfterInterview,
    IReadOnlyList<Guid> Waiting,
    int? UsualDaysToAnswer,
    IReadOnlyList<WeekNumbers> Weeks,
    ApplicationMetrics Overall,
    IReadOnlyList<SourceMetrics> Sources);

/// <summary>The numbers of one source.</summary>
/// <param name="Source">Where the jobs were found.</param>
/// <param name="Metrics">Its numbers.</param>
public sealed record SourceMetrics(JobSource Source, ApplicationMetrics Metrics);
