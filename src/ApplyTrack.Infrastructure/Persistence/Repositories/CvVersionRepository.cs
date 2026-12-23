using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace ApplyTrack.Infrastructure.Persistence.Repositories;

/// <summary>EF Core implementation of <see cref="ICvVersionRepository"/>.</summary>
internal sealed class CvVersionRepository(AppDbContext dbContext) : ICvVersionRepository
{
    public Task<CvVersion?> FindAsync(Guid userId, Guid cvVersionId, CancellationToken cancellationToken = default) =>
        dbContext.CvVersions.SingleOrDefaultAsync(c => c.Id == cvVersionId && c.UserId == userId, cancellationToken);

    public async Task<IReadOnlyList<CvVersion>> ListAsync(Guid userId, CancellationToken cancellationToken = default) =>
        await dbContext.CvVersions.Where(c => c.UserId == userId).ToListAsync(cancellationToken);

    public async Task<IReadOnlyDictionary<Guid, int>> CountUsesAsync(Guid userId, CancellationToken cancellationToken = default) =>
        await dbContext.JobApplications
            .Where(a => a.UserId == userId && a.CvVersionId != null)
            .GroupBy(a => a.CvVersionId!.Value)
            .Select(g => new { Id = g.Key, Count = g.Count() })
            .ToDictionaryAsync(g => g.Id, g => g.Count, cancellationToken);

    public void Add(CvVersion cvVersion) => dbContext.CvVersions.Add(cvVersion);

    public void Remove(CvVersion cvVersion) => dbContext.CvVersions.Remove(cvVersion);

    public Task SaveChangesAsync(CancellationToken cancellationToken = default) =>
        dbContext.SaveChangesAsync(cancellationToken);
}
