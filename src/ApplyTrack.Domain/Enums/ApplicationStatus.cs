namespace ApplyTrack.Domain.Enums;

/// <summary>Where an application stands. The order is the order of the board columns.</summary>
public enum ApplicationStatus
{
    /// <summary>Found, but not applied yet.</summary>
    Saved,

    /// <summary>The application was sent.</summary>
    Applied,

    /// <summary>A test or task was given.</summary>
    Assessment,

    /// <summary>In the interview stage.</summary>
    Interview,

    /// <summary>The company made an offer.</summary>
    Offer,

    /// <summary>The company said no.</summary>
    Rejected,

    /// <summary>The applicant stepped back.</summary>
    Withdrawn
}
