using ApplyTrack.Api.Extensions;
using ApplyTrack.Application.Features.FollowUps;
using Microsoft.AspNetCore.Mvc;

namespace ApplyTrack.Api.Controllers;

/// <summary>Follow-ups of the signed-in user's applications.</summary>
/// <param name="service">The use-case service this controller delegates to.</param>
[ApiController]
[Route("api")]
public sealed class FollowUpsController(FollowUpService service) : ControllerBase
{
    /// <summary>Adds a follow-up to an application.</summary>
    [HttpPost("applications/{applicationId:guid}/follow-ups")]
    public async Task<ActionResult<FollowUpResponse>> Add(
        Guid applicationId,
        SaveFollowUpRequest request,
        CancellationToken cancellationToken) =>
        StatusCode(StatusCodes.Status201Created, await service.AddAsync(User.GetUserId(), applicationId, request, cancellationToken));

    /// <summary>Changes the title and the day.</summary>
    [HttpPut("follow-ups/{id:guid}")]
    public async Task<ActionResult<FollowUpResponse>> Update(
        Guid id,
        SaveFollowUpRequest request,
        CancellationToken cancellationToken) =>
        Ok(await service.UpdateAsync(User.GetUserId(), id, request, cancellationToken));

    /// <summary>Ticks a follow-up off.</summary>
    [HttpPost("follow-ups/{id:guid}/done")]
    public async Task<ActionResult<FollowUpResponse>> Complete(Guid id, CancellationToken cancellationToken) =>
        Ok(await service.CompleteAsync(User.GetUserId(), id, cancellationToken));

    /// <summary>Opens a finished follow-up again.</summary>
    [HttpPost("follow-ups/{id:guid}/reopen")]
    public async Task<ActionResult<FollowUpResponse>> Reopen(Guid id, CancellationToken cancellationToken) =>
        Ok(await service.ReopenAsync(User.GetUserId(), id, cancellationToken));

    /// <summary>Deletes a follow-up.</summary>
    [HttpDelete("follow-ups/{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await service.DeleteAsync(User.GetUserId(), id, cancellationToken);
        return NoContent();
    }
}
