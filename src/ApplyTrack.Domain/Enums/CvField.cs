namespace ApplyTrack.Domain.Enums;

/// <summary>Personal details that a CV can print or leave out.</summary>
public enum CvField
{
    /// <summary>Email.</summary>
    Email,

    /// <summary>Phone number.</summary>
    Phone,

    /// <summary>City or area.</summary>
    City,

    /// <summary>LinkedIn, GitHub or a website.</summary>
    Links,

    /// <summary>The profile photo.</summary>
    Photo,

    /// <summary>Full home address.</summary>
    HomeAddress,

    /// <summary>Father's name.</summary>
    FathersName,

    /// <summary>Mother's name.</summary>
    MothersName,

    /// <summary>Phone number of a parent or guardian.</summary>
    ParentPhone,

    /// <summary>Date of birth.</summary>
    DateOfBirth,

    /// <summary>Gender.</summary>
    Gender,

    /// <summary>Marital status.</summary>
    MaritalStatus,

    /// <summary>Nationality.</summary>
    Nationality,

    /// <summary>Anything else a job asks for.</summary>
    OtherDetails
}
