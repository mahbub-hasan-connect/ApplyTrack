using System.ComponentModel.DataAnnotations;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Application.Features.Notifications;

// Request and response shapes for notifications and reminder settings.

/// <summary>What a notification is about.</summary>
public enum NotificationKind
{
    /// <summary>An interview is on the next day.</summary>
    InterviewDay,

    /// <summary>An interview starts within the hour.</summary>
    InterviewHour,

    /// <summary>The deadline of a saved job comes near.</summary>
    Deadline,

    /// <summary>The last day to answer an offer comes near.</summary>
    Offer,

    /// <summary>A follow-up is due.</summary>
    FollowUp,

    /// <summary>An application got no answer for more than two weeks.</summary>
    NoAnswer,

    /// <summary>The user moved an application to another status. It is news, not a reminder, so it is always read.</summary>
    Moved
}

/// <summary>One notification. The app writes its text from these values.</summary>
/// <param name="Key">Names this notification when it is marked as read.</param>
/// <param name="Kind">What it is about.</param>
/// <param name="AtUtc">When it appeared (UTC).</param>
/// <param name="IsRead">True when the user has read it.</param>
/// <param name="ApplicationId">The application it belongs to.</param>
/// <param name="Company">Company of that application.</param>
/// <param name="Role">Role of that application.</param>
/// <param name="AppliedOn">When that application was sent.</param>
/// <param name="DueOn">The deadline, the last day to answer, or the day of the follow-up.</param>
/// <param name="Title">Only for a follow-up: what to do.</param>
/// <param name="StartsAtUtc">Only for an interview: when it starts (UTC).</param>
/// <param name="Round">Only for an interview: which round.</param>
/// <param name="Mode">Only for an interview: online, phone or onsite.</param>
/// <param name="Location">Only for an interview: the address.</param>
/// <param name="Status">Only for a move: the new status.</param>
public sealed record NotificationResponse(
    string Key,
    NotificationKind Kind,
    DateTime AtUtc,
    bool IsRead,
    Guid ApplicationId,
    string Company,
    string Role,
    DateOnly? AppliedOn,
    DateOnly? DueOn = null,
    string? Title = null,
    DateTime? StartsAtUtc = null,
    InterviewRound? Round = null,
    InterviewMode? Mode = null,
    string? Location = null,
    ApplicationStatus? Status = null);

/// <summary>Body of "mark as read".</summary>
/// <param name="Keys">The notifications that were read.</param>
public sealed record MarkReadRequest([Required, MaxLength(1000)] IReadOnlyList<string> Keys);

/// <summary>Which reminders to show, and how early. It is both the answer and the body of a change.</summary>
/// <param name="Interviews">One day and one hour before an interview.</param>
/// <param name="Deadlines">Before the deadline of a saved job.</param>
/// <param name="DeadlineDays">So many days before.</param>
/// <param name="Offers">Before the last day to answer an offer.</param>
/// <param name="OfferDays">So many days before.</param>
/// <param name="FollowUps">On the day of a follow-up.</param>
/// <param name="NoAnswer">After 14 days without an answer.</param>
public sealed record ReminderSettingsDto(
    bool Interviews,
    bool Deadlines,
    int DeadlineDays,
    bool Offers,
    int OfferDays,
    bool FollowUps,
    bool NoAnswer)
{
    /// <summary>Copies the stored settings.</summary>
    public static ReminderSettingsDto From(ReminderSettings s)
    {
        ArgumentNullException.ThrowIfNull(s);
        return new(s.Interviews, s.Deadlines, s.DeadlineDays, s.Offers, s.OfferDays, s.FollowUps, s.NoAnswer);
    }
}
