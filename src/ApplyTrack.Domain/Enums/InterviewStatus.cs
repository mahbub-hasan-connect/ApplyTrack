namespace ApplyTrack.Domain.Enums;

/// <summary>What happened to a planned interview.</summary>
public enum InterviewStatus
{
    /// <summary>Planned, or waiting for its result.</summary>
    Scheduled,

    /// <summary>It took place.</summary>
    Completed,

    /// <summary>It did not take place.</summary>
    Cancelled
}
