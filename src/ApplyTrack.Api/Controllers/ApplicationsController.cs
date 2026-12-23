using ApplyTrack.Api.Extensions;
using ApplyTrack.Application.Features.Applications;
using Microsoft.AspNetCore.Mvc;

namespace ApplyTrack.Api.Controllers;

/// <summary>The signed-in user's applications.</summary>
/// <param name="service">The use-case service this controller delegates to.</param>
[ApiController]
[Route("api/applications")]
public sealed class ApplicationsController(ApplicationService service) : ControllerBase
{
    /// <summary>One page of applications, with search, filters and sort.</summary>
    [HttpGet]
    public async Task<ActionResult<ApplicationListResponse>> List(
        [FromQuery] ApplicationListQuery query,
        CancellationToken cancellationToken) =>
        Ok(await service.ListAsync(User.GetUserId(), query, cancellationToken));

    /// <summary>One application with its timeline.</summary>
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApplicationResponse>> Get(Guid id, CancellationToken cancellationToken) =>
        Ok(await service.GetAsync(User.GetUserId(), id, cancellationToken));

    /// <summary>Adds an application.</summary>
    [HttpPost]
    public async Task<ActionResult<ApplicationResponse>> Create(
        CreateApplicationRequest request,
        CancellationToken cancellationToken)
    {
        var created = await service.CreateAsync(User.GetUserId(), request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    /// <summary>Edits an application. The status has its own endpoint.</summary>
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ApplicationResponse>> Update(
        Guid id,
        UpdateApplicationRequest request,
        CancellationToken cancellationToken) =>
        Ok(await service.UpdateAsync(User.GetUserId(), id, request, cancellationToken));

    /// <summary>Deletes an application and everything under it.</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await service.DeleteAsync(User.GetUserId(), id, cancellationToken);
        return NoContent();
    }

    /// <summary>Moves an application to another status.</summary>
    [HttpPost("{id:guid}/status")]
    public async Task<ActionResult<ApplicationResponse>> ChangeStatus(
        Guid id,
        ChangeStatusRequest request,
        CancellationToken cancellationToken) =>
        Ok(await service.ChangeStatusAsync(User.GetUserId(), id, request, cancellationToken));

    /// <summary>Takes back the latest status change.</summary>
    [HttpDelete("{id:guid}/status/{changeId:guid}")]
    public async Task<ActionResult<ApplicationResponse>> UndoStatus(
        Guid id,
        Guid changeId,
        CancellationToken cancellationToken) =>
        Ok(await service.UndoStatusAsync(User.GetUserId(), id, changeId, cancellationToken));
}
