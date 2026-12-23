using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Common.Interfaces;

/// <summary>Persistence for CV versions. Every read is limited to one user's rows.</summary>
public interface ICvVersionRepository
{
    /// <summary>Finds one of the user's CV versions, or null.</summary>
    Task<CvVersion?> FindAsync(Guid userId, Guid cvVersionId, CancellationToken cancellationToken = default);

    /// <summary>All of the user's CV versions, archived ones included.</summary>
    Task<IReadOnlyList<CvVersion>> ListAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>How many of the user's applications use each CV version. Unused ones are absent.</summary>
    Task<IReadOnlyDictionary<Guid, int>> CountUsesAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>Marks a new CV version to be inserted on the next save.</summary>
    void Add(CvVersion cvVersion);

    /// <summary>Marks a CV version to be deleted on the next save.</summary>
    void Remove(CvVersion cvVersion);

    /// <summary>Saves all pending changes.</summary>
    Task SaveChangesAsync(CancellationToken cancellationToken = default);
}
