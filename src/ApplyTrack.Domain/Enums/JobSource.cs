namespace ApplyTrack.Domain.Enums;

/// <summary>Where the job was found.</summary>
public enum JobSource
{
    /// <summary>LinkedIn.</summary>
    LinkedIn,

    /// <summary>Bdjobs.</summary>
    Bdjobs,

    /// <summary>Someone recommended it.</summary>
    Referral,

    /// <summary>The company's own website.</summary>
    CompanyWebsite,

    /// <summary>Facebook.</summary>
    Facebook,

    /// <summary>Email.</summary>
    Email,

    /// <summary>Anywhere else.</summary>
    Other
}
