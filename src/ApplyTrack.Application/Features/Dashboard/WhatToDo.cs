using ApplyTrack.Application.Common;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Application.Features.Dashboard;

/// <summary>What kind of thing there is to do.</summary>
public enum ToDoKind
{
    /// <summary>An open follow-up.</summary>
    FollowUp,

    /// <summary>A scheduled interview. On an earlier day it still needs its result.</summary>
    Interview,

    /// <summary>The deadline of a saved application.</summary>
    Deadline,

    /// <summary>The last day to answer an offer.</summary>
    Decision
}

/// <summary>One line of the "What to do" panel.</summary>
/// <param name="Kind">What kind of thing it is.</param>
/// <param name="ItemId">Id of the follow-up or interview; the application id for a deadline or a decision.</param>
/// <param name="ApplicationId">The application it belongs to.</param>
/// <param name="Company">Company of that application.</param>
/// <param name="Role">Role of that application.</param>
/// <param name="DueOn">The day.</param>
/// <param name="Title">Only for a follow-up: what to do.</param>
/// <param name="Round">Only for an interview: which round.</param>
/// <param name="StartsAtUtc">Only for an interview: when it starts (UTC).</param>
public sealed record ToDoItem(
    ToDoKind Kind,
    Guid ItemId,
    Guid ApplicationId,
    string Company,
    string Role,
    DateOnly DueOn,
    string? Title = null,
    InterviewRound? Round = null,
    DateTime? StartsAtUtc = null);

/// <summary>The "What to do" panel: open items, grouped by how soon they are due.</summary>
/// <param name="Overdue">Before today.</param>
/// <param name="Today">Today.</param>
/// <param name="NextDays">Tomorrow until seven days from today.</param>
public sealed record WhatToDo(
    IReadOnlyList<ToDoItem> Overdue,
    IReadOnlyList<ToDoItem> Today,
    IReadOnlyList<ToDoItem> NextDays)
{
    private const int DaysAhead = 7;

    /// <summary>Collects everything that is open. Rejected and withdrawn applications are left out.</summary>
    public static WhatToDo From(IEnumerable<JobApplication> applications, DateOnly today)
    {
        // Items without a time come first within their day (null sorts before any time).
        var items = applications
            .Where(a => !a.IsClosed)
            .SelectMany(ItemsOf)
            .OrderBy(i => i.DueOn)
            .ThenBy(i => i.StartsAtUtc)
            .ThenBy(i => i.Company, StringComparer.OrdinalIgnoreCase)
            .ToList();

        return new WhatToDo(
            items.Where(i => i.DueOn < today).ToList(),
            items.Where(i => i.DueOn == today).ToList(),
            items.Where(i => i.DueOn > today && i.DueOn <= today.AddDays(DaysAhead)).ToList());
    }

    private static IEnumerable<ToDoItem> ItemsOf(JobApplication a)
    {
        foreach (var followUp in a.FollowUps.Where(f => f.DoneAtUtc is null))
        {
            yield return new ToDoItem(ToDoKind.FollowUp, followUp.Id, a.Id, a.Company, a.Role, followUp.DueOn, Title: followUp.Title);
        }

        foreach (var interview in a.Interviews.Where(i => i.Status == InterviewStatus.Scheduled))
        {
            yield return new ToDoItem(
                ToDoKind.Interview, interview.Id, a.Id, a.Company, a.Role, LocalTime.ToLocalDate(interview.StartsAtUtc),
                Round: interview.Round, StartsAtUtc: interview.StartsAtUtc);
        }

        if (a.Status == ApplicationStatus.Saved && a.DeadlineOn is { } deadline)
        {
            yield return new ToDoItem(ToDoKind.Deadline, a.Id, a.Id, a.Company, a.Role, deadline);
        }

        if (a.Status == ApplicationStatus.Offer && a.Offer is { Answer: OfferAnswer.Pending, DecideBy: { } decideBy })
        {
            yield return new ToDoItem(ToDoKind.Decision, a.Id, a.Id, a.Company, a.Role, decideBy);
        }
    }
}
