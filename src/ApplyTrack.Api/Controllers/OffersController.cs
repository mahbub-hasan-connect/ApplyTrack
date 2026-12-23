using ApplyTrack.Api.Extensions;
using ApplyTrack.Application.Features.Offers;
using ApplyTrack.Domain.Entities;
using Microsoft.AspNetCore.Mvc;

namespace ApplyTrack.Api.Controllers;

/// <summary>Offers of the signed-in user's applications.</summary>
/// <param name="service">The use-case service this controller delegates to.</param>
[ApiController]
[Route("api")]
public sealed class OffersController(OfferService service) : ControllerBase
{
    /// <summary>All offers, the one to decide first on top.</summary>
    [HttpGet("offers")]
    public async Task<ActionResult<IReadOnlyList<OfferResponse>>> List(CancellationToken cancellationToken) =>
        Ok(await service.ListAsync(User.GetUserId(), cancellationToken));

    /// <summary>Adds the offer of an application, or replaces it.</summary>
    [HttpPut("applications/{applicationId:guid}/offer")]
    public async Task<ActionResult<OfferResponse>> Save(
        Guid applicationId,
        OfferDetails details,
        CancellationToken cancellationToken) =>
        Ok(await service.SaveAsync(User.GetUserId(), applicationId, details, cancellationToken));

    /// <summary>Records the answer to an offer.</summary>
    [HttpPost("applications/{applicationId:guid}/offer/answer")]
    public async Task<ActionResult<OfferResponse>> Answer(
        Guid applicationId,
        AnswerOfferRequest request,
        CancellationToken cancellationToken) =>
        Ok(await service.AnswerAsync(User.GetUserId(), applicationId, request.Answer, cancellationToken));

    /// <summary>Deletes the offer of an application.</summary>
    [HttpDelete("applications/{applicationId:guid}/offer")]
    public async Task<IActionResult> Delete(Guid applicationId, CancellationToken cancellationToken)
    {
        await service.DeleteAsync(User.GetUserId(), applicationId, cancellationToken);
        return NoContent();
    }
}
