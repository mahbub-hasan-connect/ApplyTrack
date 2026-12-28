using ApplyTrack.Application.Features.CvDocuments;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.CvVersions;

// Request and response shapes for the CV version endpoints.

/// <summary>Body of "add" and "edit".</summary>
/// <param name="Name">For example "Backend CV v3"; unique per user.</param>
/// <param name="Note">Optional note.</param>
public sealed record SaveCvVersionRequest(string? Name, string? Note);

/// <summary>One CV version.</summary>
/// <param name="Id">CV version id.</param>
/// <param name="Name">Its name.</param>
/// <param name="Note">Optional note.</param>
/// <param name="IsArchived">True when it is no longer offered for new applications.</param>
/// <param name="UseCount">How many applications use it.</param>
/// <param name="Document">The CV itself. Null when only the name was saved.</param>
public sealed record CvVersionResponse(Guid Id, string Name, string? Note, bool IsArchived, int UseCount, CvDocumentSummary? Document = null)
{
    internal static CvVersionResponse From(CvVersion version, IReadOnlyDictionary<Guid, int> uses, CvDocumentSummary? document) =>
        new(version.Id, version.Name, version.Note, version.IsArchived, uses.GetValueOrDefault(version.Id), document);
}
