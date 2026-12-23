namespace ApplyTrack.Domain.Enums;

/// <summary>Which round of interviews it is.</summary>
public enum InterviewRound
{
    /// <summary>First talk with HR.</summary>
    HrScreen,

    /// <summary>Technical interview.</summary>
    Technical,

    /// <summary>System design interview.</summary>
    SystemDesign,

    /// <summary>Talk with the hiring manager.</summary>
    HiringManager,

    /// <summary>Last round.</summary>
    Final,

    /// <summary>Anything else.</summary>
    Other
}
