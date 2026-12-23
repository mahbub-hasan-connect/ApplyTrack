using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Domain.Entities;

/// <summary>
/// The descriptive fields of an application, as typed in the form.
/// Status and apply date are not here, because they have their own rules.
/// </summary>
public sealed record ApplicationDetails
{
    /// <summary>Company name (required).</summary>
    public string? Company { get; init; }

    /// <summary>Job title (required).</summary>
    public string? Role { get; init; }

    /// <summary>Link to the job post.</summary>
    public string? JobUrl { get; init; }

    /// <summary>Where the job is.</summary>
    public string? Location { get; init; }

    /// <summary>Full-time, part-time and so on.</summary>
    public JobType? JobType { get; init; }

    /// <summary>Remote, hybrid or onsite.</summary>
    public WorkModel? WorkModel { get; init; }

    /// <summary>Kind of work. Null means: decide from the role.</summary>
    public RoleArea? RoleArea { get; init; }

    /// <summary>Lowest monthly salary.</summary>
    public decimal? SalaryMin { get; init; }

    /// <summary>Highest monthly salary.</summary>
    public decimal? SalaryMax { get; init; }

    /// <summary>Currency of the salary.</summary>
    public string? Currency { get; init; } = Currencies.Default;

    /// <summary>Where the job was found.</summary>
    public JobSource Source { get; init; } = JobSource.Other;

    /// <summary>Last day to apply.</summary>
    public DateOnly? DeadlineOn { get; init; }

    /// <summary>The CV version that was sent.</summary>
    public Guid? CvVersionId { get; init; }

    /// <summary>Free notes.</summary>
    public string? Notes { get; init; }

    /// <summary>Recruiter's name.</summary>
    public string? RecruiterName { get; init; }

    /// <summary>Recruiter's email.</summary>
    public string? RecruiterEmail { get; init; }

    /// <summary>Recruiter's phone, in any format.</summary>
    public string? RecruiterPhone { get; init; }

    /// <summary>Recruiter's LinkedIn page.</summary>
    public string? RecruiterLinkedIn { get; init; }
}
