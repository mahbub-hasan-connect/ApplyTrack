using ApplyTrack.Application.Common;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Application.Features.Calendar;

/// <summary>What happens on a day of the calendar.</summary>
public enum CalendarKind
{
    /// <summary>An interview.</summary>
    Interview,

    /// <summary>The last day to apply for a job.</summary>
    Deadline,

    /// <summary>The last day to answer an offer.</summary>
    Offer,

    /// <summary>A follow-up.</summary>
    FollowUp
}

/// <summary>One entry of the calendar.</summary>
/// <param name="Kind">What it is.</param>
/// <param name="ItemId">Id of the interview or follow-up; the application id for the other two.</param>
/// <param name="ApplicationId">The application it belongs to.</param>
/// <param name="Company">Company of that application.</param>
/// <param name="Role">Role of that application.</param>
/// <param name="On">The day.</param>
/// <param name="IsDone">True when there is nothing left to do for it.</param>
/// <param name="StartsAtUtc">Only for an interview: when it starts (UTC).</param>
/// <param name="Title">Only for a follow-up: what to do.</param>
public sealed record CalendarEntry(
    CalendarKind Kind,
    Guid ItemId,
    Guid ApplicationId,
    string Company,
    string Role,
    DateOnly On,
    bool IsDone,
    DateTime? StartsAtUtc = null,
    string? Title = null);

/// <summary>Every date the user entered, for the calendar.</summary>
/// <param name="applications">Stored applications.</param>
public sealed class CalendarService(IJobApplicationRepository applications)
{
    /// <summary>All entries, also past and finished ones, by day and time.</summary>
    public async Task<IReadOnlyList<CalendarEntry>> ListAsync(Guid userId, CancellationToken cancellationToken = default) =>
        From(await applications.ListAllAsync(userId, cancellationToken));

    /// <summary>
    /// The entries of these applications. Cancelled interviews are left out, and so is everything that
    /// was still planned when an application was closed.
    /// </summary>
    public static IReadOnlyList<CalendarEntry> From(IEnumerable<JobApplication> applications) =>
        applications
            .SelectMany(EntriesOf)
            .OrderBy(e => e.On)
            .ThenBy(e => e.StartsAtUtc is null)
            .ThenBy(e => e.StartsAtUtc)
            .ThenBy(e => e.Company, StringComparer.OrdinalIgnoreCase)
            .ToList();

    private static IEnumerable<CalendarEntry> EntriesOf(JobApplication a)
    {
        foreach (var i in a.Interviews.Where(i => i.Status == InterviewStatus.Completed || (i.Status == InterviewStatus.Scheduled && !a.IsClosed)))
        {
            yield return New(a, CalendarKind.Interview, i.Id, LocalTime.ToLocalDate(i.StartsAtUtc), i.Status == InterviewStatus.Completed) with { StartsAtUtc = i.StartsAtUtc };
        }

        foreach (var f in a.FollowUps.Where(f => f.DoneAtUtc is not null || !a.IsClosed))
        {
            yield return New(a, CalendarKind.FollowUp, f.Id, f.DueOn, f.DoneAtUtc is not null) with { Title = f.Title };
        }

        if (a.DeadlineOn is { } deadline)
        {
            yield return New(a, CalendarKind.Deadline, a.Id, deadline, a.Status != ApplicationStatus.Saved);
        }

        if (a.Offer is { DecideBy: { } decideBy } offer)
        {
            yield return New(a, CalendarKind.Offer, a.Id, decideBy, a.Status != ApplicationStatus.Offer || offer.Answer != OfferAnswer.Pending);
        }
    }

    private static CalendarEntry New(JobApplication a, CalendarKind kind, Guid itemId, DateOnly on, bool isDone) =>
        new(kind, itemId, a.Id, a.Company, a.Role, on, isDone);
}
