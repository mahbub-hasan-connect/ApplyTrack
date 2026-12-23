using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Tests.Application.Fakes;

/// <summary>In-memory stand-in for the CV version table.</summary>
internal sealed class FakeCvVersionRepository : ICvVersionRepository
{
    private readonly List<CvVersion> _versions = [];

    /// <summary>Use counts the test wants to pretend.</summary>
    public Dictionary<Guid, int> Uses { get; } = [];

    public Task<CvVersion?> FindAsync(Guid userId, Guid cvVersionId, CancellationToken cancellationToken = default) =>
        Task.FromResult(_versions.SingleOrDefault(v => v.Id == cvVersionId && v.UserId == userId));

    public Task<IReadOnlyList<CvVersion>> ListAsync(Guid userId, CancellationToken cancellationToken = default) =>
        Task.FromResult<IReadOnlyList<CvVersion>>(_versions.Where(v => v.UserId == userId).ToList());

    public Task<IReadOnlyDictionary<Guid, int>> CountUsesAsync(Guid userId, CancellationToken cancellationToken = default) =>
        Task.FromResult<IReadOnlyDictionary<Guid, int>>(Uses);

    public void Add(CvVersion cvVersion) => _versions.Add(cvVersion);

    public void Remove(CvVersion cvVersion) => _versions.Remove(cvVersion);

    public Task SaveChangesAsync(CancellationToken cancellationToken = default) => Task.CompletedTask;
}
