using ApplyTrack.Api.Extensions;
using ApplyTrack.Application.Features.CvDocuments;
using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;
using Microsoft.AspNetCore.Mvc;

namespace ApplyTrack.Api.Controllers;

/// <summary>The signed-in user's CVs: one per CV version and one per application. Each is a separate copy.</summary>
/// <param name="service">The use-case service this controller delegates to.</param>
[ApiController]
[Route("api")]
public sealed class CvDocumentsController(CvDocumentService service) : ControllerBase
{
    /// <summary>The largest body with the content of a CV.</summary>
    internal const int ContentMaxBytes = 512 * 1024;

    /// <summary>The header with the name of an uploaded file, encoded like a part of a web address.</summary>
    private const string FileNameHeader = "X-File-Name";

    /// <summary>Makes the CV of a version, from the profile or from another version.</summary>
    [HttpPost("cv-versions/{id:guid}/cv")]
    public async Task<ActionResult<CvDocumentResponse>> MakeForVersion(Guid id, MakeCvRequest request, CancellationToken cancellationToken) =>
        Ok(await service.MakeForVersionAsync(User.GetUserId(), id, request, cancellationToken));

    /// <summary>Makes the CV of an application, from the profile or from a version.</summary>
    [HttpPost("applications/{id:guid}/cv")]
    public async Task<ActionResult<CvDocumentResponse>> MakeForApplication(Guid id, MakeCvRequest request, CancellationToken cancellationToken) =>
        Ok(await service.MakeForApplicationAsync(User.GetUserId(), id, request, cancellationToken));

    /// <summary>Uploads the CV of a version. The body is the file itself.</summary>
    [HttpPut("cv-versions/{id:guid}/cv/file")]
    [Consumes(CvFileCheck.Pdf, CvFileCheck.Word)]
    [RequestSizeLimit(CvFileCheck.MaxBytes + 1024)]
    public async Task<IActionResult> UploadForVersion(Guid id, CancellationToken cancellationToken)
    {
        await service.UploadForVersionAsync(User.GetUserId(), id, SentName(), await ReadBodyAsync(cancellationToken), cancellationToken);
        return NoContent();
    }

    /// <summary>Uploads the CV of an application. The body is the file itself.</summary>
    [HttpPut("applications/{id:guid}/cv/file")]
    [Consumes(CvFileCheck.Pdf, CvFileCheck.Word)]
    [RequestSizeLimit(CvFileCheck.MaxBytes + 1024)]
    public async Task<IActionResult> UploadForApplication(Guid id, CancellationToken cancellationToken)
    {
        await service.UploadForApplicationAsync(User.GetUserId(), id, SentName(), await ReadBodyAsync(cancellationToken), cancellationToken);
        return NoContent();
    }

    /// <summary>One CV with its content.</summary>
    [HttpGet("cvs/{id:guid}")]
    public async Task<ActionResult<CvDocumentResponse>> Get(Guid id, CancellationToken cancellationToken) =>
        Ok(await service.GetAsync(User.GetUserId(), id, cancellationToken));

    /// <summary>Saves what one CV says.</summary>
    [HttpPut("cvs/{id:guid}")]
    [RequestSizeLimit(ContentMaxBytes)]
    public async Task<ActionResult<CvDocumentResponse>> Save(Guid id, SaveCvContentRequest request, CancellationToken cancellationToken) =>
        Ok(await service.SaveAsync(User.GetUserId(), id, request, cancellationToken));

    /// <summary>Removes one CV. The version or application stays.</summary>
    [HttpDelete("cvs/{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await service.DeleteAsync(User.GetUserId(), id, cancellationToken);
        return NoContent();
    }

    /// <summary>Lets the user change the CV of a job they applied to.</summary>
    [HttpPost("cvs/{id:guid}/unlock")]
    public async Task<ActionResult<CvDocumentResponse>> Unlock(Guid id, CancellationToken cancellationToken) =>
        Ok(await service.UnlockAsync(User.GetUserId(), id, cancellationToken));

    /// <summary>Protects the CV of a job they applied to.</summary>
    [HttpPost("cvs/{id:guid}/lock")]
    public async Task<ActionResult<CvDocumentResponse>> Lock(Guid id, CancellationToken cancellationToken) =>
        Ok(await service.LockAsync(User.GetUserId(), id, cancellationToken));

    /// <summary>Copies a CV into a new CV version.</summary>
    [HttpPost("cvs/{id:guid}/save-as-version")]
    public async Task<IActionResult> SaveAsVersion(Guid id, SaveAsVersionRequest request, CancellationToken cancellationToken)
    {
        await service.SaveAsVersionAsync(User.GetUserId(), id, request, cancellationToken);
        return NoContent();
    }

    /// <summary>The uploaded file of a CV. Nobody but its owner can ask for it.</summary>
    [HttpGet("cvs/{id:guid}/file")]
    public async Task<IActionResult> GetFile(Guid id, CancellationToken cancellationToken)
    {
        var file = await service.GetFileAsync(User.GetUserId(), id, cancellationToken);
        return Private(file, file.Name);
    }

    /// <summary>The photo on a CV.</summary>
    [HttpGet("cvs/{id:guid}/photo")]
    public async Task<IActionResult> GetPhoto(Guid id, CancellationToken cancellationToken) =>
        Private(await service.GetPhotoAsync(User.GetUserId(), id, cancellationToken), null);

    private FileContentResult Private(CvFile file, string? downloadName)
    {
        Response.Headers.CacheControl = "private, no-store";
        Response.Headers.XContentTypeOptions = "nosniff";
        return File(file.Content, file.ContentType, downloadName);
    }

    private string SentName() => Uri.UnescapeDataString(Request.Headers[FileNameHeader].ToString());

    private async Task<byte[]> ReadBodyAsync(CancellationToken cancellationToken)
    {
        using var content = new MemoryStream();
        try
        {
            await Request.Body.CopyToAsync(content, cancellationToken);
        }
        catch (BadHttpRequestException exception) when (exception.StatusCode == StatusCodes.Status413PayloadTooLarge)
        {
            throw new DomainException(CvFileCheck.TooLarge);
        }

        return content.ToArray();
    }
}
