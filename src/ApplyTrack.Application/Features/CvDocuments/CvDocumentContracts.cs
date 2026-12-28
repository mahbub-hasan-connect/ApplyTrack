using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.CvDocuments;

// Request and response shapes for the profile and for CVs.

/// <summary>"My Profile".</summary>
/// <param name="Content">What is in it.</param>
/// <param name="UpdatedAtUtc">Last change (UTC). Null when nothing was saved yet.</param>
public sealed record CvProfileResponse(CvContent Content, DateTime? UpdatedAtUtc);

/// <summary>Body of "save the profile" and "save a CV".</summary>
/// <param name="Content">The whole new content.</param>
/// <param name="UpdatedAtUtc">The "last change" that the user had on screen. When there is a newer one, nothing is saved and the answer is 409.</param>
public sealed record SaveCvContentRequest(CvContent? Content, DateTime? UpdatedAtUtc);

/// <summary>Body of "make a CV".</summary>
/// <param name="CvVersionId">The version to copy. Null means: from the profile.</param>
public sealed record MakeCvRequest(Guid? CvVersionId);

/// <summary>Body of "save as a CV version".</summary>
/// <param name="Name">Name of the new version.</param>
/// <param name="Note">Optional note.</param>
public sealed record SaveAsVersionRequest(string? Name, string? Note);

/// <summary>What a CV is, without its content.</summary>
/// <param name="Id">CV id.</param>
/// <param name="FileName">Name of the uploaded file. Null when the CV was made in the app.</param>
/// <param name="FileSize">Its size in bytes.</param>
/// <param name="StartedFrom">What it was copied from: "My Profile" or the name of a version.</param>
/// <param name="IsLocked">True for a CV that was sent and must be unlocked before a change.</param>
/// <param name="UpdatedAtUtc">Last change (UTC).</param>
public sealed record CvDocumentSummary(Guid Id, string? FileName, int? FileSize, string? StartedFrom, bool IsLocked, DateTime UpdatedAtUtc);

/// <summary>A CV with its content.</summary>
/// <param name="Id">CV id.</param>
/// <param name="Content">What it says. Null for an uploaded file.</param>
/// <param name="HasPhoto">True when it prints a photo.</param>
/// <param name="StartedFrom">What it was copied from.</param>
/// <param name="IsLocked">True for a CV that was sent and must be unlocked before a change.</param>
/// <param name="CvVersionId">The version it belongs to.</param>
/// <param name="ApplicationId">The application it belongs to.</param>
/// <param name="Name">Name of the version, or of the company.</param>
/// <param name="Role">Job title, for the CV of an application.</param>
/// <param name="UpdatedAtUtc">Last change (UTC).</param>
public sealed record CvDocumentResponse(
    Guid Id,
    CvContent? Content,
    bool HasPhoto,
    string? StartedFrom,
    bool IsLocked,
    Guid? CvVersionId,
    Guid? ApplicationId,
    string Name,
    string? Role,
    DateTime UpdatedAtUtc);
