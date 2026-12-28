using ApplyTrack.Application.Features.CvDocuments;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Common.Interfaces;

/// <summary>Stores profiles, CVs and their files. Every read asks for the owner.</summary>
public interface ICvDocumentRepository
{
    /// <summary>The user's profile, or null when nothing was saved yet.</summary>
    Task<CvProfile?> FindProfileAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>Adds the profile.</summary>
    void Add(CvProfile profile);

    /// <summary>One CV of the user.</summary>
    Task<CvDocument?> FindAsync(Guid userId, Guid documentId, CancellationToken cancellationToken = default);

    /// <summary>The CV of a version.</summary>
    Task<CvDocument?> FindForVersionAsync(Guid userId, Guid cvVersionId, CancellationToken cancellationToken = default);

    /// <summary>The CV of an application.</summary>
    Task<CvDocument?> FindForApplicationAsync(Guid userId, Guid applicationId, CancellationToken cancellationToken = default);

    /// <summary>What the CVs of all the user's versions are, by version id. Contents and files are not loaded.</summary>
    Task<IReadOnlyDictionary<Guid, CvDocumentSummary>> ListForVersionsAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>What the CV of an application is. Its content and file are not loaded.</summary>
    Task<CvDocumentSummary?> SummaryForApplicationAsync(JobApplication application, CancellationToken cancellationToken = default);

    /// <summary>The ids of all the user's applications that have a CV of their own.</summary>
    Task<IReadOnlySet<Guid>> ListApplicationsWithCvAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>Adds a CV.</summary>
    void Add(CvDocument document);

    /// <summary>Removes a CV.</summary>
    void Remove(CvDocument document);

    /// <summary>One file of the user.</summary>
    Task<CvFile?> FindFileAsync(Guid userId, Guid fileId, CancellationToken cancellationToken = default);

    /// <summary>Adds a file.</summary>
    void Add(CvFile file);

    /// <summary>How many bytes all files of the user have together.</summary>
    Task<long> CountBytesAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>Deletes the user's files that no CV uses any more.</summary>
    Task DeleteUnusedFilesAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>Saves all changes.</summary>
    Task SaveChangesAsync(CancellationToken cancellationToken = default);
}
