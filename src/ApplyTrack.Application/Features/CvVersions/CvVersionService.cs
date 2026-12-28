using ApplyTrack.Application.Common.Exceptions;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.CvVersions;

/// <summary>The user's named CV versions.</summary>
/// <param name="cvVersions">Stored CV versions.</param>
/// <param name="documents">The CVs behind the names.</param>
public sealed class CvVersionService(ICvVersionRepository cvVersions, ICvDocumentRepository documents)
{
    /// <summary>All of the user's CV versions with their use counts: active ones first, then by name.</summary>
    public async Task<IReadOnlyList<CvVersionResponse>> ListAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var versions = await cvVersions.ListAsync(userId, cancellationToken);
        var uses = await cvVersions.CountUsesAsync(userId, cancellationToken);
        var cvs = await documents.ListForVersionsAsync(userId, cancellationToken);
        return versions
            .OrderBy(v => v.IsArchived)
            .ThenBy(v => v.Name, StringComparer.OrdinalIgnoreCase)
            .Select(v => CvVersionResponse.From(v, uses, cvs.GetValueOrDefault(v.Id)))
            .ToList();
    }

    /// <summary>Adds a CV version.</summary>
    public async Task<CvVersionResponse> CreateAsync(
        Guid userId,
        SaveCvVersionRequest request,
        CancellationToken cancellationToken = default)
    {
        var version = CvVersion.Create(userId, request.Name, request.Note);
        await EnsureNameIsFreeAsync(version, cancellationToken);
        cvVersions.Add(version);
        return await SaveAsync(version, cancellationToken);
    }

    /// <summary>Changes the name and note.</summary>
    public async Task<CvVersionResponse> UpdateAsync(
        Guid userId,
        Guid cvVersionId,
        SaveCvVersionRequest request,
        CancellationToken cancellationToken = default)
    {
        var version = await RequireAsync(userId, cvVersionId, cancellationToken);
        version.Update(request.Name, request.Note);
        await EnsureNameIsFreeAsync(version, cancellationToken);
        return await SaveAsync(version, cancellationToken);
    }

    /// <summary>Hides a CV version from the picker.</summary>
    public async Task<CvVersionResponse> ArchiveAsync(Guid userId, Guid cvVersionId, CancellationToken cancellationToken = default)
    {
        var version = await RequireAsync(userId, cvVersionId, cancellationToken);
        version.Archive();
        return await SaveAsync(version, cancellationToken);
    }

    /// <summary>Offers an archived CV version again.</summary>
    public async Task<CvVersionResponse> RestoreAsync(Guid userId, Guid cvVersionId, CancellationToken cancellationToken = default)
    {
        var version = await RequireAsync(userId, cvVersionId, cancellationToken);
        version.Restore();
        return await SaveAsync(version, cancellationToken);
    }

    /// <summary>Deletes a CV version that no application uses.</summary>
    public async Task DeleteAsync(Guid userId, Guid cvVersionId, CancellationToken cancellationToken = default)
    {
        var version = await RequireAsync(userId, cvVersionId, cancellationToken);
        var uses = await cvVersions.CountUsesAsync(userId, cancellationToken);
        if (uses.ContainsKey(version.Id))
        {
            throw new DomainException("This CV version is used by an application. Archive it instead.");
        }

        cvVersions.Remove(version);
        await cvVersions.SaveChangesAsync(cancellationToken);
        await documents.DeleteUnusedFilesAsync(userId, cancellationToken);
    }

    private async Task<CvVersion> RequireAsync(Guid userId, Guid cvVersionId, CancellationToken cancellationToken) =>
        await cvVersions.FindAsync(userId, cvVersionId, cancellationToken)
        ?? throw new NotFoundException("CV version not found.");

    private async Task EnsureNameIsFreeAsync(CvVersion version, CancellationToken cancellationToken)
    {
        var others = await cvVersions.ListAsync(version.UserId, cancellationToken);
        if (others.Any(o => o.Id != version.Id && string.Equals(o.Name, version.Name, StringComparison.OrdinalIgnoreCase)))
        {
            throw new DomainException($"You already have a CV version named \"{version.Name}\".");
        }
    }

    private async Task<CvVersionResponse> SaveAsync(CvVersion version, CancellationToken cancellationToken)
    {
        await cvVersions.SaveChangesAsync(cancellationToken);
        var uses = await cvVersions.CountUsesAsync(version.UserId, cancellationToken);
        var cvs = await documents.ListForVersionsAsync(version.UserId, cancellationToken);
        return CvVersionResponse.From(version, uses, cvs.GetValueOrDefault(version.Id));
    }
}
