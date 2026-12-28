using ApplyTrack.Application.Common.Exceptions;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.CvDocuments;

/// <summary>
/// The CVs of versions and applications. Making one from the profile or from a version always copies, so no save here
/// reaches another CV or the profile.
/// </summary>
/// <param name="documents">Stored CVs and files.</param>
/// <param name="cvVersions">Stored CV versions.</param>
/// <param name="applications">Stored applications.</param>
/// <param name="profiles">The profile that a new CV starts from.</param>
/// <param name="accounts">Has the profile photo.</param>
public sealed class CvDocumentService(
    ICvDocumentRepository documents,
    ICvVersionRepository cvVersions,
    IJobApplicationRepository applications,
    CvProfileService profiles,
    IUserAccountService accounts)
{
    private const string FromProfile = "My Profile";

    /// <summary>Makes the CV of a version that has none yet.</summary>
    public async Task<CvDocumentResponse> MakeForVersionAsync(Guid userId, Guid versionId, MakeCvRequest request, CancellationToken cancellationToken = default)
    {
        var version = await RequireVersionAsync(userId, versionId, cancellationToken);
        await EnsureNoneAsync(documents.FindForVersionAsync(userId, versionId, cancellationToken));
        return await AddAsync((await StartAsync(userId, request.CvVersionId, cancellationToken)).For(version), cancellationToken);
    }

    /// <summary>Makes the CV of an application that has none yet.</summary>
    public async Task<CvDocumentResponse> MakeForApplicationAsync(Guid userId, Guid applicationId, MakeCvRequest request, CancellationToken cancellationToken = default)
    {
        var application = await RequireApplicationAsync(userId, applicationId, cancellationToken);
        await EnsureNoneAsync(documents.FindForApplicationAsync(userId, applicationId, cancellationToken));

        var document = (await StartAsync(userId, request.CvVersionId, cancellationToken)).For(application);
        // For a job that was sent before, the user is only now writing down what they sent.
        document.Unlock(application);
        if (request.CvVersionId is { } versionId)
        {
            application.ChooseCvVersion(versionId);
        }

        return await AddAsync(document, cancellationToken);
    }

    /// <summary>Saves an uploaded file as the CV of a version, or replaces the file it had.</summary>
    public async Task UploadForVersionAsync(Guid userId, Guid versionId, string? name, byte[] content, CancellationToken cancellationToken = default)
    {
        var version = await RequireVersionAsync(userId, versionId, cancellationToken);
        var document = await documents.FindForVersionAsync(userId, versionId, cancellationToken);
        var file = await AddFileAsync(CvFileCheck.Check(userId, name, content), cancellationToken);
        if (document is null)
        {
            documents.Add(CvDocument.Upload(userId, file).For(version));
        }
        else
        {
            document.ReplaceFile(file);
        }

        await SaveAndCleanAsync(userId, cancellationToken);
    }

    /// <summary>Saves an uploaded file as the CV of an application, or replaces the file it had.</summary>
    public async Task UploadForApplicationAsync(Guid userId, Guid applicationId, string? name, byte[] content, CancellationToken cancellationToken = default)
    {
        var application = await RequireApplicationAsync(userId, applicationId, cancellationToken);
        var document = await documents.FindForApplicationAsync(userId, applicationId, cancellationToken);
        if (document is not null)
        {
            EnsureOpen(document, application);
        }

        var file = await AddFileAsync(CvFileCheck.Check(userId, name, content), cancellationToken);
        if (document is null)
        {
            document = CvDocument.Upload(userId, file).For(application);
            document.Unlock(application);
            documents.Add(document);
        }
        else
        {
            document.ReplaceFile(file);
        }

        await SaveAndCleanAsync(userId, cancellationToken);
    }

    /// <summary>One CV with its content.</summary>
    public async Task<CvDocumentResponse> GetAsync(Guid userId, Guid documentId, CancellationToken cancellationToken = default) =>
        await RespondAsync(await RequireAsync(userId, documentId, cancellationToken), cancellationToken);

    /// <summary>Saves what one CV says. The profile and all other CVs stay as they are.</summary>
    public async Task<CvDocumentResponse> SaveAsync(Guid userId, Guid documentId, SaveCvContentRequest request, CancellationToken cancellationToken = default)
    {
        var document = await RequireAsync(userId, documentId, cancellationToken);
        EnsureOpen(document, await FindApplicationAsync(document, cancellationToken));
        if (request.UpdatedAtUtc is { } opened && opened.ToUniversalTime() != document.UpdatedAtUtc)
        {
            throw new ConflictException("This CV was changed in another tab or on another device after you opened it. Reload the page and try again.");
        }

        document.Update(request.Content ?? throw new DomainException("The CV is empty."));
        if (!document.WantsPhoto)
        {
            document.SetPhoto(null);
        }
        else if (document.PhotoFileId is null)
        {
            var photo = await accounts.FindPhotoAsync(userId, cancellationToken)
                ?? throw new DomainException("You have no photo yet. Add one in Settings first.");
            document.SetPhoto(await AddFileAsync(new CvFile(userId, "photo", photo.ContentType, photo.Content), cancellationToken));
        }

        await SaveAndCleanAsync(userId, cancellationToken);
        return await RespondAsync(document, cancellationToken);
    }

    /// <summary>Removes the CV of an application or a version. Whatever it was copied from stays.</summary>
    public async Task DeleteAsync(Guid userId, Guid documentId, CancellationToken cancellationToken = default)
    {
        var document = await RequireAsync(userId, documentId, cancellationToken);
        var application = await FindApplicationAsync(document, cancellationToken);
        EnsureOpen(document, application);
        documents.Remove(document);
        if (application?.CvVersionId is { } versionId
            && await cvVersions.FindAsync(userId, versionId, cancellationToken) is { } version
            && version.Name == document.StartedFrom)
        {
            application.ChooseCvVersion(null);
        }

        await SaveAndCleanAsync(userId, cancellationToken);
    }

    /// <summary>Lets the user change a CV that was sent.</summary>
    public Task<CvDocumentResponse> UnlockAsync(Guid userId, Guid documentId, CancellationToken cancellationToken = default) =>
        ChangeLockAsync(userId, documentId, (document, application) => document.Unlock(application), cancellationToken);

    /// <summary>Protects the sent CV again.</summary>
    public Task<CvDocumentResponse> LockAsync(Guid userId, Guid documentId, CancellationToken cancellationToken = default) =>
        ChangeLockAsync(userId, documentId, (document, _) => document.Lock(), cancellationToken);

    /// <summary>Copies a CV into a new CV version.</summary>
    public async Task SaveAsVersionAsync(Guid userId, Guid documentId, SaveAsVersionRequest request, CancellationToken cancellationToken = default)
    {
        var document = await RequireAsync(userId, documentId, cancellationToken);
        var version = CvVersion.Create(userId, request.Name, request.Note);
        var others = await cvVersions.ListAsync(userId, cancellationToken);
        if (others.Any(o => string.Equals(o.Name, version.Name, StringComparison.OrdinalIgnoreCase)))
        {
            throw new DomainException($"You already have a CV version named \"{version.Name}\".");
        }

        cvVersions.Add(version);
        documents.Add(document.Copy(document.StartedFrom).For(version));
        await documents.SaveChangesAsync(cancellationToken);
    }

    /// <summary>The uploaded file of a CV.</summary>
    public async Task<CvFile> GetFileAsync(Guid userId, Guid documentId, CancellationToken cancellationToken = default) =>
        await ReadFileAsync(userId, (await RequireAsync(userId, documentId, cancellationToken)).FileId, cancellationToken);

    /// <summary>The photo on a CV.</summary>
    public async Task<CvFile> GetPhotoAsync(Guid userId, Guid documentId, CancellationToken cancellationToken = default) =>
        await ReadFileAsync(userId, (await RequireAsync(userId, documentId, cancellationToken)).PhotoFileId, cancellationToken);

    /// <summary>A new CV, copied from a version or made from the profile.</summary>
    private async Task<CvDocument> StartAsync(Guid userId, Guid? fromVersionId, CancellationToken cancellationToken)
    {
        if (fromVersionId is { } id)
        {
            var version = await RequireVersionAsync(userId, id, cancellationToken);
            var original = await documents.FindForVersionAsync(userId, id, cancellationToken)
                ?? throw new DomainException($"\"{version.Name}\" is only a name. Add its content or a file first.");
            return original.Copy(version.Name);
        }

        var profile = await profiles.GetAsync(userId, cancellationToken);
        return CvDocument.Make(userId, profile.Content.ToNewCv(), FromProfile);
    }

    private async Task<CvDocumentResponse> AddAsync(CvDocument document, CancellationToken cancellationToken)
    {
        documents.Add(document);
        await documents.SaveChangesAsync(cancellationToken);
        return await RespondAsync(document, cancellationToken);
    }

    private async Task<CvFile> AddFileAsync(CvFile file, CancellationToken cancellationToken)
    {
        if (await documents.CountBytesAsync(file.UserId, cancellationToken) + file.Size > CvFileCheck.MaxBytesPerUser)
        {
            throw new DomainException("Your files can have 25 MB together. Delete one that you no longer need.");
        }

        documents.Add(file);
        return file;
    }

    private async Task SaveAndCleanAsync(Guid userId, CancellationToken cancellationToken)
    {
        await documents.SaveChangesAsync(cancellationToken);
        await documents.DeleteUnusedFilesAsync(userId, cancellationToken);
    }

    private async Task<CvDocumentResponse> ChangeLockAsync(Guid userId, Guid documentId, Action<CvDocument, JobApplication> change, CancellationToken cancellationToken)
    {
        var document = await RequireAsync(userId, documentId, cancellationToken);
        var application = await FindApplicationAsync(document, cancellationToken);
        if (application?.SentChangeId is null)
        {
            throw new DomainException("Only the CV of a job you applied to can be locked.");
        }

        change(document, application);
        await documents.SaveChangesAsync(cancellationToken);
        return await RespondAsync(document, cancellationToken);
    }

    private static void EnsureOpen(CvDocument document, JobApplication? application)
    {
        if (document.IsLocked(application))
        {
            throw new DomainException("This is the CV you sent, so it is locked. Unlock it first.");
        }
    }

    private static async Task EnsureNoneAsync(Task<CvDocument?> existing)
    {
        if (await existing is not null)
        {
            throw new DomainException("There is already a CV here. Change it, or remove it first.");
        }
    }

    private async Task<CvFile> ReadFileAsync(Guid userId, Guid? fileId, CancellationToken cancellationToken) =>
        (fileId is { } id ? await documents.FindFileAsync(userId, id, cancellationToken) : null)
        ?? throw new NotFoundException("File not found.");

    private async Task<CvDocument> RequireAsync(Guid userId, Guid documentId, CancellationToken cancellationToken) =>
        await documents.FindAsync(userId, documentId, cancellationToken) ?? throw new NotFoundException("CV not found.");

    private async Task<CvVersion> RequireVersionAsync(Guid userId, Guid versionId, CancellationToken cancellationToken) =>
        await cvVersions.FindAsync(userId, versionId, cancellationToken) ?? throw new NotFoundException("CV version not found.");

    private async Task<JobApplication> RequireApplicationAsync(Guid userId, Guid applicationId, CancellationToken cancellationToken) =>
        await applications.FindAsync(userId, applicationId, cancellationToken) ?? throw new NotFoundException("Application not found.");

    private async Task<JobApplication?> FindApplicationAsync(CvDocument document, CancellationToken cancellationToken) =>
        document.JobApplicationId is { } id ? await applications.FindAsync(document.UserId, id, cancellationToken) : null;

    private async Task<CvDocumentResponse> RespondAsync(CvDocument document, CancellationToken cancellationToken)
    {
        var application = await FindApplicationAsync(document, cancellationToken);
        var version = document.CvVersionId is { } id ? await cvVersions.FindAsync(document.UserId, id, cancellationToken) : null;
        return new CvDocumentResponse(
            document.Id, document.Content, document.PhotoFileId is not null, document.StartedFrom, document.IsLocked(application),
            document.CvVersionId, document.JobApplicationId, application?.Company ?? version?.Name ?? string.Empty, application?.Role,
            document.UpdatedAtUtc);
    }
}
