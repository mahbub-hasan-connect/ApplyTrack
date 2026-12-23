using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.StarStories;

// Request and response shapes for the STAR story endpoints.

/// <summary>Body of "add" and "edit".</summary>
/// <param name="Title">Short name of the story (required).</param>
/// <param name="Situation">What was going on.</param>
/// <param name="Task">What had to be done.</param>
/// <param name="Action">What the user did.</param>
/// <param name="Result">What came out of it.</param>
public sealed record SaveStarStoryRequest(string? Title, string? Situation, string? Task, string? Action, string? Result);

/// <summary>One story.</summary>
/// <param name="Id">Story id.</param>
/// <param name="Title">Short name of the story.</param>
/// <param name="Situation">What was going on.</param>
/// <param name="Task">What had to be done.</param>
/// <param name="Action">What the user did.</param>
/// <param name="Result">What came out of it.</param>
public sealed record StarStoryResponse(Guid Id, string Title, string? Situation, string? Task, string? Action, string? Result)
{
    internal static StarStoryResponse From(StarStory s) => new(s.Id, s.Title, s.Situation, s.Task, s.Action, s.Result);
}
