using ApplyTrack.Api.Extensions;
using ApplyTrack.Application.Features.StarStories;
using Microsoft.AspNetCore.Mvc;

namespace ApplyTrack.Api.Controllers;

/// <summary>The signed-in user's STAR stories.</summary>
/// <param name="service">The use-case service this controller delegates to.</param>
[ApiController]
[Route("api/star-stories")]
public sealed class StarStoriesController(StarStoryService service) : ControllerBase
{
    /// <summary>All stories, by title.</summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<StarStoryResponse>>> List(CancellationToken cancellationToken) =>
        Ok(await service.ListAsync(User.GetUserId(), cancellationToken));

    /// <summary>Adds a story.</summary>
    [HttpPost]
    public async Task<ActionResult<StarStoryResponse>> Create(SaveStarStoryRequest request, CancellationToken cancellationToken) =>
        StatusCode(StatusCodes.Status201Created, await service.CreateAsync(User.GetUserId(), request, cancellationToken));

    /// <summary>Changes a story.</summary>
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<StarStoryResponse>> Update(
        Guid id,
        SaveStarStoryRequest request,
        CancellationToken cancellationToken) =>
        Ok(await service.UpdateAsync(User.GetUserId(), id, request, cancellationToken));

    /// <summary>Deletes a story.</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await service.DeleteAsync(User.GetUserId(), id, cancellationToken);
        return NoContent();
    }
}
