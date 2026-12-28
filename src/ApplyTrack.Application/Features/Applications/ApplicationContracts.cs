using ApplyTrack.Application.Features.CvDocuments;
using ApplyTrack.Application.Features.FollowUps;
using ApplyTrack.Application.Features.Interviews;
using ApplyTrack.Application.Features.Offers;
using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Application.Features.Applications;

// Request and response shapes for the application endpoints.

/// <summary>The form fields shared by "add" and "edit".</summary>
public abstract record ApplicationFields
{
    /// <summary>Company name (required).</summary>
    public string? Company { get; init; }

    /// <summary>Job title (required).</summary>
    public string? Role { get; init; }

    /// <summary>Link to the job post (http or https).</summary>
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

    /// <summary>BDT, USD, EUR or GBP.</summary>
    public string? Currency { get; init; } = Currencies.Default;

    /// <summary>Where the job was found.</summary>
    public JobSource Source { get; init; } = JobSource.Other;

    /// <summary>The apply date. Null while the application is only saved.</summary>
    public DateOnly? AppliedOn { get; init; }

    /// <summary>Last day to apply.</summary>
    public DateOnly? DeadlineOn { get; init; }

    /// <summary>One of the user's own CV versions.</summary>
    public Guid? CvVersionId { get; init; }

    /// <summary>Free notes.</summary>
    public string? Notes { get; init; }

    /// <summary>Recruiter's name.</summary>
    public string? RecruiterName { get; init; }

    /// <summary>Recruiter's email.</summary>
    public string? RecruiterEmail { get; init; }

    /// <summary>Recruiter's phone.</summary>
    public string? RecruiterPhone { get; init; }

    /// <summary>Recruiter's LinkedIn page.</summary>
    public string? RecruiterLinkedIn { get; init; }

    internal ApplicationDetails ToDetails() => new()
    {
        Company = Company,
        Role = Role,
        JobUrl = JobUrl,
        Location = Location,
        JobType = JobType,
        WorkModel = WorkModel,
        RoleArea = RoleArea,
        SalaryMin = SalaryMin,
        SalaryMax = SalaryMax,
        Currency = Currency,
        Source = Source,
        DeadlineOn = DeadlineOn,
        CvVersionId = CvVersionId,
        Notes = Notes,
        RecruiterName = RecruiterName,
        RecruiterEmail = RecruiterEmail,
        RecruiterPhone = RecruiterPhone,
        RecruiterLinkedIn = RecruiterLinkedIn
    };
}

/// <summary>Body of "add an application".</summary>
public sealed record CreateApplicationRequest : ApplicationFields
{
    /// <summary>The first status; anything except Withdrawn.</summary>
    public ApplicationStatus Status { get; init; } = ApplicationStatus.Saved;

    /// <summary>For a status after Applied: the day it reached that status (default today).</summary>
    public DateOnly? StatusOn { get; init; }

    /// <summary>For a new application in status Applied: the day of a "Follow up with ..." reminder. Null means none.</summary>
    public DateOnly? FollowUpOn { get; init; }
}

/// <summary>Body of "edit an application". The status has its own endpoint.</summary>
public sealed record UpdateApplicationRequest : ApplicationFields
{
    /// <summary>
    /// The "last change" of the application when the form was opened. When it was changed since then, nothing is
    /// saved and the answer is 409. Null saves in any case.
    /// </summary>
    public DateTime? UpdatedAtUtc { get; init; }
}

/// <summary>Body of "change the status".</summary>
/// <param name="Status">The new status.</param>
/// <param name="OccurredOn">The day it happened (default today).</param>
/// <param name="AppliedOn">The apply date, when the application was never sent before.</param>
/// <param name="Note">Optional note for the timeline.</param>
/// <param name="FollowUpOn">For a move to Applied: the day of a "Follow up with ..." reminder. Null means none.</param>
public sealed record ChangeStatusRequest(
    ApplicationStatus Status,
    DateOnly? OccurredOn = null,
    DateOnly? AppliedOn = null,
    string? Note = null,
    DateOnly? FollowUpOn = null);

/// <summary>One row of the applications list.</summary>
/// <param name="Id">Application id.</param>
/// <param name="Company">Company name.</param>
/// <param name="Role">Job title.</param>
/// <param name="Status">Current status.</param>
/// <param name="Source">Where the job was found.</param>
/// <param name="JobType">Kind of employment.</param>
/// <param name="WorkModel">Remote, hybrid or onsite.</param>
/// <param name="RoleArea">Kind of work.</param>
/// <param name="Location">Where the job is.</param>
/// <param name="AppliedOn">Apply date.</param>
/// <param name="DeadlineOn">Last day to apply.</param>
/// <param name="CvVersionName">Name of the CV version that was sent.</param>
/// <param name="HasOwnCv">True when a CV was made or uploaded for this job.</param>
/// <param name="SalaryMin">Lowest monthly salary.</param>
/// <param name="SalaryMax">Highest monthly salary.</param>
/// <param name="Currency">Currency of the salary.</param>
/// <param name="JobUrl">Link to the job post.</param>
/// <param name="CreatedAtUtc">When it was added (UTC).</param>
/// <param name="UpdatedAtUtc">Last change (UTC).</param>
public sealed record ApplicationListItem(
    Guid Id,
    string Company,
    string Role,
    ApplicationStatus Status,
    JobSource Source,
    JobType? JobType,
    WorkModel? WorkModel,
    RoleArea RoleArea,
    string? Location,
    DateOnly? AppliedOn,
    DateOnly? DeadlineOn,
    string? CvVersionName,
    bool HasOwnCv,
    decimal? SalaryMin,
    decimal? SalaryMax,
    string Currency,
    string? JobUrl,
    DateTime CreatedAtUtc,
    DateTime UpdatedAtUtc);

/// <summary>One page of the applications list.</summary>
/// <param name="Items">The rows of this page.</param>
/// <param name="Total">How many applications match the filters.</param>
/// <param name="Page">Page number, from 1.</param>
/// <param name="PageSize">Rows per page.</param>
/// <param name="RoleAreas">How many applications each kind of work has. All filters count, except the one on the kind itself.</param>
public sealed record ApplicationListResponse(
    IReadOnlyList<ApplicationListItem> Items,
    int Total,
    int Page,
    int PageSize,
    IReadOnlyList<RoleAreaCount> RoleAreas);

/// <summary>How many applications have a kind of work.</summary>
/// <param name="Area">The kind of work.</param>
/// <param name="Count">Number of applications.</param>
public sealed record RoleAreaCount(RoleArea Area, int Count);

/// <summary>One timeline row.</summary>
/// <param name="Id">Row id, needed for undo.</param>
/// <param name="FromStatus">The status before; null on the first row.</param>
/// <param name="ToStatus">The status after.</param>
/// <param name="OccurredOn">The day it happened.</param>
/// <param name="Note">Optional note.</param>
public sealed record StatusChangeResponse(
    Guid Id,
    ApplicationStatus? FromStatus,
    ApplicationStatus ToStatus,
    DateOnly OccurredOn,
    string? Note);

/// <summary>Everything about one application.</summary>
public sealed record ApplicationResponse : ApplicationFields
{
    /// <summary>Application id.</summary>
    public required Guid Id { get; init; }

    /// <summary>Current status.</summary>
    public required ApplicationStatus Status { get; init; }

    /// <summary>Name of the CV version that was sent.</summary>
    public string? CvVersionName { get; init; }

    /// <summary>The CV made or uploaded for this job only.</summary>
    public CvDocumentSummary? Cv { get; init; }

    /// <summary>When it was added (UTC).</summary>
    public required DateTime CreatedAtUtc { get; init; }

    /// <summary>Last change (UTC).</summary>
    public required DateTime UpdatedAtUtc { get; init; }

    /// <summary>Status changes, oldest first.</summary>
    public required IReadOnlyList<StatusChangeResponse> Timeline { get; init; }

    /// <summary>Interviews, latest first.</summary>
    public required IReadOnlyList<InterviewResponse> Interviews { get; init; }

    /// <summary>Follow-ups: open ones first, then by day.</summary>
    public required IReadOnlyList<FollowUpResponse> FollowUps { get; init; }

    /// <summary>The offer, when there is one.</summary>
    public OfferResponse? Offer { get; init; }

    internal static ApplicationResponse From(JobApplication application, string? cvVersionName, CvDocumentSummary? cv) => new()
    {
        Id = application.Id,
        Company = application.Company,
        Role = application.Role,
        JobUrl = application.JobUrl,
        Location = application.Location,
        JobType = application.JobType,
        WorkModel = application.WorkModel,
        RoleArea = application.RoleArea,
        SalaryMin = application.SalaryMin,
        SalaryMax = application.SalaryMax,
        Currency = application.Currency,
        Source = application.Source,
        Status = application.Status,
        AppliedOn = application.AppliedOn,
        DeadlineOn = application.DeadlineOn,
        CvVersionId = application.CvVersionId,
        CvVersionName = cvVersionName,
        Cv = cv,
        Notes = application.Notes,
        RecruiterName = application.RecruiterName,
        RecruiterEmail = application.RecruiterEmail,
        RecruiterPhone = application.RecruiterPhone,
        RecruiterLinkedIn = application.RecruiterLinkedIn,
        CreatedAtUtc = application.CreatedAtUtc,
        UpdatedAtUtc = application.UpdatedAtUtc,
        Timeline = application.Timeline
            .Select(c => new StatusChangeResponse(c.Id, c.FromStatus, c.ToStatus, c.OccurredOn, c.Note))
            .ToList(),
        Interviews = application.Interviews.Select(i => InterviewResponse.From(application, i)).ToList(),
        FollowUps = application.FollowUps.Select(FollowUpResponse.From).ToList(),
        Offer = application.Offer is { } offer ? OfferResponse.From(application, offer) : null
    };
}
