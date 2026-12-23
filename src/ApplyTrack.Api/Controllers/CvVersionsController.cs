using ApplyTrack.Api.Extensions;
using ApplyTrack.Application.Features.CvVersions;
using Microsoft.AspNetCore.Mvc;

namespace ApplyTrack.Api.Controllers;

/// <summary>The signed-in user's CV versions.</summary>
/// <param name="service">The use-case service this controller delegates to.</param>
[ApiController]
[Route("api/cv-versions")]
public sealed class CvVersionsController(CvVersionService service) : ControllerBase
{
    /// <summary>All CV versions with their use counts.</summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<CvVersionResponse>>> List(CancellationToken cancellationToken) =>
        Ok(await service.ListAsync(User.GetUserId(), cancellationToken));

    /// <summary>Adds a CV version.</summary>
    [HttpPost]
    public async Task<ActionResult<CvVersionResponse>> Create(SaveCvVersionRequest request, CancellationToken cancellationToken)
    {
        var created = await service.CreateAsync(User.GetUserId(), request, cancellationToken);
        return CreatedAtAction(nameof(List), created);
    }

    /// <summary>Changes the name and note.</summary>
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<CvVersionResponse>> Update(
        Guid id,
        SaveCvVersionRequest request,
        CancellationToken cancellationToken) =>
        Ok(await service.UpdateAsync(User.GetUserId(), id, request, cancellationToken));

    /// <summary>Hides a CV version from the picker.</summary>
    [HttpPost("{id:guid}/archive")]
    public async Task<ActionResult<CvVersionResponse>> Archive(Guid id, CancellationToken cancellationToken) =>
        Ok(await service.ArchiveAsync(User.GetUserId(), id, cancellationToken));

    /// <summary>Offers an archived CV version again.</summary>
    [HttpPost("{id:guid}/restore")]
    public async Task<ActionResult<CvVersionResponse>> Restore(Guid id, CancellationToken cancellationToken) =>
        Ok(await service.RestoreAsync(User.GetUserId(), id, cancellationToken));

    /// <summary>Deletes a CV version that no application uses.</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await service.DeleteAsync(User.GetUserId(), id, cancellationToken);
        return NoContent();
    }
}
