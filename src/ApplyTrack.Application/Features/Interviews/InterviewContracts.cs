using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Application.Features.Interviews;

// Request and response shapes for the interview endpoints.

/// <summary>Body of "edit an interview", and the shared part of "add".</summary>
public record SaveInterviewRequest
{
    /// <summary>Which round it is.</summary>
    public InterviewRound Round { get; init; }

    /// <summary>When it starts, as a UTC time such as "2026-12-23T09:30:00Z".</summary>
    public DateTime StartsAtUtc { get; init; }

    /// <summary>Length in minutes (15 to 480).</summary>
    public int DurationMinutes { get; init; } = Interview.DefaultDurationMinutes;

    /// <summary>Online, phone or onsite.</summary>
    public InterviewMode Mode { get; init; }

    /// <summary>Link to the video call (http or https).</summary>
    public string? MeetingUrl { get; init; }

    /// <summary>Address or room.</summary>
    public string? Location { get; init; }

    /// <summary>What to prepare.</summary>
    public string? PrepNotes { get; init; }

    /// <summary>Questions that may come up.</summary>
    public string? LikelyQuestions { get; init; }

    internal InterviewDetails ToDetails()
    {
        // A time without "Z" or an offset could mean any time zone, so it is refused instead of guessed.
        if (StartsAtUtc != default && StartsAtUtc.Kind == DateTimeKind.Unspecified)
        {
            throw new DomainException("The start time must say its time zone, for example 2026-12-23T09:30:00Z.");
        }

        return new InterviewDetails
        {
            Round = Round,
            StartsAtUtc = StartsAtUtc.ToUniversalTime(),
            DurationMinutes = DurationMinutes,
            Mode = Mode,
            MeetingUrl = MeetingUrl,
            Location = Location,
            PrepNotes = PrepNotes,
            LikelyQuestions = LikelyQuestions
        };
    }
}

/// <summary>Body of "add an interview".</summary>
public sealed record AddInterviewRequest : SaveInterviewRequest
{
    /// <summary>True to also move the application to Interview, with today's date.</summary>
    public bool MoveToInterview { get; init; }
}

/// <summary>Body of "mark as completed, cancelled or scheduled".</summary>
/// <param name="Status">The new status.</param>
/// <param name="ResultNotes">How it went; leave it out to keep the notes.</param>
public sealed record SetInterviewStatusRequest(InterviewStatus Status, string? ResultNotes = null);

/// <summary>Which interviews to list.</summary>
public enum InterviewPeriod
{
    /// <summary>Planned and not finished yet.</summary>
    Upcoming,

    /// <summary>Finished, completed or cancelled.</summary>
    Past
}

/// <summary>One interview.</summary>
/// <param name="Id">Interview id.</param>
/// <param name="ApplicationId">The application it belongs to.</param>
/// <param name="Company">Company of that application.</param>
/// <param name="Role">Role of that application.</param>
/// <param name="Round">Which round it is.</param>
/// <param name="StartsAtUtc">Start (UTC).</param>
/// <param name="DurationMinutes">Length in minutes.</param>
/// <param name="Mode">Online, phone or onsite.</param>
/// <param name="MeetingUrl">Link to the video call.</param>
/// <param name="Location">Address or room.</param>
/// <param name="PrepNotes">What to prepare.</param>
/// <param name="LikelyQuestions">Questions that may come up.</param>
/// <param name="Status">Scheduled, completed or cancelled.</param>
/// <param name="ResultNotes">How it went.</param>
public sealed record InterviewResponse(
    Guid Id,
    Guid ApplicationId,
    string Company,
    string Role,
    InterviewRound Round,
    DateTime StartsAtUtc,
    int DurationMinutes,
    InterviewMode Mode,
    string? MeetingUrl,
    string? Location,
    string? PrepNotes,
    string? LikelyQuestions,
    InterviewStatus Status,
    string? ResultNotes)
{
    internal static InterviewResponse From(JobApplication application, Interview i) => new(
        i.Id, application.Id, application.Company, application.Role, i.Round, i.StartsAtUtc, i.DurationMinutes, i.Mode,
        i.MeetingUrl, i.Location, i.PrepNotes, i.LikelyQuestions, i.Status, i.ResultNotes);
}
