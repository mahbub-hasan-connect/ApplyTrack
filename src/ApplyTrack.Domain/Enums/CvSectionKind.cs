namespace ApplyTrack.Domain.Enums;

/// <summary>The parts of a CV, in their usual order.</summary>
public enum CvSectionKind
{
    /// <summary>A few lines about the person.</summary>
    Summary,

    /// <summary>Work experience.</summary>
    Experience,

    /// <summary>Education.</summary>
    Education,

    /// <summary>Skills, in named groups.</summary>
    Skills,

    /// <summary>Projects.</summary>
    Projects,

    /// <summary>Certifications.</summary>
    Certifications,

    /// <summary>People an employer can ask. They hold contact details of others, so a CV leaves them out at first.</summary>
    References
}
