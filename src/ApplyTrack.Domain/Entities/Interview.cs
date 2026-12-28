using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Domain.Entities;

/// <summary>One interview of an application. Add it with <see cref="JobApplication.AddInterview"/>.</summary>
public sealed class Interview : BaseEntity
{
    /// <summary>Length when nothing else is chosen.</summary>
    public const int DefaultDurationMinutes = 60;

    /// <summary>Maximum length of the meeting link.</summary>
    public const int UrlMaxLength = 500;

    /// <summary>Maximum length of the location.</summary>
    public const int LocationMaxLength = 200;

    /// <summary>Maximum length of the prep notes and of the likely questions.</summary>
    public const int NotesMaxLength = 4000;

    /// <summary>Maximum length of the result notes.</summary>
    public const int ResultMaxLength = 2000;

    private const int MinDurationMinutes = 15;
    private const int MaxDurationMinutes = 480;

    // Required by EF Core to rebuild the object from the database.
    private Interview()
    {
    }

    internal Interview(InterviewDetails details) => Update(details);

    /// <summary>The application this interview belongs to.</summary>
    public Guid JobApplicationId { get; private set; }

    /// <summary>Which round it is.</summary>
    public InterviewRound Round { get; private set; }

    /// <summary>When it starts (UTC).</summary>
    public DateTime StartsAtUtc { get; private set; }

    /// <summary>Length in minutes.</summary>
    public int DurationMinutes { get; private set; }

    /// <summary>Online, phone or onsite.</summary>
    public InterviewMode Mode { get; private set; }

    /// <summary>Link to the video call.</summary>
    public string? MeetingUrl { get; private set; }

    /// <summary>Address or room.</summary>
    public string? Location { get; private set; }

    /// <summary>What to prepare.</summary>
    public string? PrepNotes { get; private set; }

    /// <summary>Questions that may come up.</summary>
    public string? LikelyQuestions { get; private set; }

    /// <summary>Scheduled, completed or cancelled.</summary>
    public InterviewStatus Status { get; private set; }

    /// <summary>How it went.</summary>
    public string? ResultNotes { get; private set; }

    /// <summary>When it ends (UTC).</summary>
    public DateTime EndsAtUtc => StartsAtUtc.AddMinutes(DurationMinutes);

    /// <summary>True while it is still planned and has not ended yet.</summary>
    public bool IsUpcoming(DateTime nowUtc) => Status == InterviewStatus.Scheduled && EndsAtUtc > nowUtc;

    /// <summary>Changes the form fields. The status and the result stay.</summary>
    public void Update(InterviewDetails details)
    {
        ArgumentNullException.ThrowIfNull(details);

        if (details.StartsAtUtc == default)
        {
            throw new DomainException("Date and time are required.");
        }

        Guard.Day(DateOnly.FromDateTime(details.StartsAtUtc), "Interview date");
        if (details.DurationMinutes is < MinDurationMinutes or > MaxDurationMinutes)
        {
            throw new DomainException($"Duration must be {MinDurationMinutes} to {MaxDurationMinutes} minutes.");
        }

        Round = Guard.Defined(details.Round, "Round");
        StartsAtUtc = details.StartsAtUtc;
        DurationMinutes = details.DurationMinutes;
        Mode = Guard.Defined(details.Mode, "Mode");
        MeetingUrl = Guard.OptionalUrl(details.MeetingUrl, "Meeting link", UrlMaxLength);
        Location = Guard.Optional(details.Location, "Location", LocationMaxLength);
        PrepNotes = Guard.Optional(details.PrepNotes, "Prep notes", NotesMaxLength);
        LikelyQuestions = Guard.Optional(details.LikelyQuestions, "Likely questions", NotesMaxLength);
    }

    /// <summary>Marks it as completed, cancelled, or scheduled again.</summary>
    /// <param name="status">The new status. The same status is allowed, to change only the notes.</param>
    /// <param name="resultNotes">How it went; null keeps the notes as they are.</param>
    /// <param name="nowUtc">The current time (UTC).</param>
    public void SetStatus(InterviewStatus status, string? resultNotes, DateTime nowUtc)
    {
        Guard.Defined(status, "Status");
        if (status == InterviewStatus.Completed && nowUtc < StartsAtUtc)
        {
            throw new DomainException("An interview cannot be completed before it starts.");
        }

        Status = status;
        if (resultNotes is not null)
        {
            ResultNotes = Guard.Optional(resultNotes, "Result notes", ResultMaxLength);
        }
    }
}
