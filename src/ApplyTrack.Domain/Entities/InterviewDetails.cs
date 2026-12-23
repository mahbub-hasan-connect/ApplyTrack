using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Domain.Entities;

/// <summary>The fields of an interview, as typed in the form.</summary>
public sealed record InterviewDetails
{
    /// <summary>Which round it is.</summary>
    public InterviewRound Round { get; init; }

    /// <summary>When it starts (UTC). May be in the past, so old interviews can be logged.</summary>
    public DateTime StartsAtUtc { get; init; }

    /// <summary>Length in minutes.</summary>
    public int DurationMinutes { get; init; } = Interview.DefaultDurationMinutes;

    /// <summary>Online, phone or onsite.</summary>
    public InterviewMode Mode { get; init; }

    /// <summary>Link to the video call.</summary>
    public string? MeetingUrl { get; init; }

    /// <summary>Address or room.</summary>
    public string? Location { get; init; }

    /// <summary>What to prepare.</summary>
    public string? PrepNotes { get; init; }

    /// <summary>Questions that may come up.</summary>
    public string? LikelyQuestions { get; init; }
}
