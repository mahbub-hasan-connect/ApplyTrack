using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Common.Interfaces;

/// <summary>Persistence for STAR stories. Every read is limited to one user's rows.</summary>
public interface IStarStoryRepository
{
    /// <summary>Finds one of the user's stories, or null.</summary>
    Task<StarStory?> FindAsync(Guid userId, Guid storyId, CancellationToken cancellationToken = default);

    /// <summary>All of the user's stories, by title.</summary>
    Task<IReadOnlyList<StarStory>> ListAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>Marks a new story to be inserted on the next save.</summary>
    void Add(StarStory story);

    /// <summary>Marks a story to be deleted on the next save.</summary>
    void Remove(StarStory story);

    /// <summary>Saves all pending changes.</summary>
    Task SaveChangesAsync(CancellationToken cancellationToken = default);
}
