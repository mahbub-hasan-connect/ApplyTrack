using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace ApplyTrack.Infrastructure.Persistence.Repositories;

/// <summary>EF Core implementation of <see cref="IStarStoryRepository"/>.</summary>
internal sealed class StarStoryRepository(AppDbContext dbContext) : IStarStoryRepository
{
    public Task<StarStory?> FindAsync(Guid userId, Guid storyId, CancellationToken cancellationToken = default) =>
        dbContext.StarStories.SingleOrDefaultAsync(s => s.Id == storyId && s.UserId == userId, cancellationToken);

    public async Task<IReadOnlyList<StarStory>> ListAsync(Guid userId, CancellationToken cancellationToken = default) =>
        await dbContext.StarStories.Where(s => s.UserId == userId).OrderBy(s => s.Title).ToListAsync(cancellationToken);

    public void Add(StarStory story) => dbContext.StarStories.Add(story);

    public void Remove(StarStory story) => dbContext.StarStories.Remove(story);

    public Task SaveChangesAsync(CancellationToken cancellationToken = default) =>
        dbContext.SaveChangesAsync(cancellationToken);
}
