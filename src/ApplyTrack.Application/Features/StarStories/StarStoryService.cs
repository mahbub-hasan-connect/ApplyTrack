using ApplyTrack.Application.Common.Exceptions;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.StarStories;

/// <summary>The user's STAR stories, kept ready for any interview.</summary>
/// <param name="stories">Stored stories.</param>
public sealed class StarStoryService(IStarStoryRepository stories)
{
    /// <summary>All of the user's stories, by title.</summary>
    public async Task<IReadOnlyList<StarStoryResponse>> ListAsync(Guid userId, CancellationToken cancellationToken = default) =>
        (await stories.ListAsync(userId, cancellationToken)).Select(StarStoryResponse.From).ToList();

    /// <summary>Adds a story.</summary>
    public async Task<StarStoryResponse> CreateAsync(
        Guid userId,
        SaveStarStoryRequest request,
        CancellationToken cancellationToken = default)
    {
        var story = StarStory.Create(userId, request.Title, request.Situation, request.Task, request.Action, request.Result);
        stories.Add(story);
        await stories.SaveChangesAsync(cancellationToken);
        return StarStoryResponse.From(story);
    }

    /// <summary>Changes a story.</summary>
    public async Task<StarStoryResponse> UpdateAsync(
        Guid userId,
        Guid storyId,
        SaveStarStoryRequest request,
        CancellationToken cancellationToken = default)
    {
        var story = await RequireAsync(userId, storyId, cancellationToken);
        story.Update(request.Title, request.Situation, request.Task, request.Action, request.Result);
        await stories.SaveChangesAsync(cancellationToken);
        return StarStoryResponse.From(story);
    }

    /// <summary>Deletes a story.</summary>
    public async Task DeleteAsync(Guid userId, Guid storyId, CancellationToken cancellationToken = default)
    {
        stories.Remove(await RequireAsync(userId, storyId, cancellationToken));
        await stories.SaveChangesAsync(cancellationToken);
    }

    private async Task<StarStory> RequireAsync(Guid userId, Guid storyId, CancellationToken cancellationToken) =>
        await stories.FindAsync(userId, storyId, cancellationToken) ?? throw new NotFoundException("Story not found.");
}
