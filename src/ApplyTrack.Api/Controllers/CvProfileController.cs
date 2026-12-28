using ApplyTrack.Api.Extensions;
using ApplyTrack.Application.Features.CvDocuments;
using Microsoft.AspNetCore.Mvc;

namespace ApplyTrack.Api.Controllers;

/// <summary>The signed-in user's "My Profile".</summary>
/// <param name="service">The use-case service this controller delegates to.</param>
[ApiController]
[Route("api/profile")]
public sealed class CvProfileController(CvProfileService service) : ControllerBase
{
    /// <summary>The profile.</summary>
    [HttpGet]
    public async Task<ActionResult<CvProfileResponse>> Get(CancellationToken cancellationToken) =>
        Ok(await service.GetAsync(User.GetUserId(), cancellationToken));

    /// <summary>Saves the whole profile. CVs made from it earlier do not change.</summary>
    [HttpPut]
    [RequestSizeLimit(CvDocumentsController.ContentMaxBytes)]
    public async Task<ActionResult<CvProfileResponse>> Save(SaveCvContentRequest request, CancellationToken cancellationToken) =>
        Ok(await service.SaveAsync(User.GetUserId(), request, cancellationToken));
}
