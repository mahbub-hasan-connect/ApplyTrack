using ApplyTrack.Api.Extensions;
using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Application.Features.Export;
using Microsoft.AspNetCore.Mvc;

namespace ApplyTrack.Api.Controllers;

/// <summary>Downloads of the signed-in user's applications. They take the same search, filters and sort as the list.</summary>
/// <param name="service">The use-case service this controller delegates to.</param>
[ApiController]
[Route("api/export")]
public sealed class ExportController(ExportService service) : ControllerBase
{
    /// <summary>The list as an Excel workbook.</summary>
    [HttpGet("applications.xlsx")]
    public async Task<FileContentResult> Excel([FromQuery] ApplicationListQuery query, CancellationToken cancellationToken) =>
        ToFile(await service.ToExcelAsync(User.GetUserId(), query, cancellationToken));

    /// <summary>The list as a CSV file.</summary>
    [HttpGet("applications.csv")]
    public async Task<FileContentResult> Csv([FromQuery] ApplicationListQuery query, CancellationToken cancellationToken) =>
        ToFile(await service.ToCsvAsync(User.GetUserId(), query, cancellationToken));

    private FileContentResult ToFile(ExportFile file) => File(file.Content, file.ContentType, file.FileName);
}
