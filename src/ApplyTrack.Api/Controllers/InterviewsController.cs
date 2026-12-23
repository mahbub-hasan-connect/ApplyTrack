using System.Text;
using ApplyTrack.Api.Extensions;
using ApplyTrack.Application.Features.Interviews;
using Microsoft.AspNetCore.Mvc;

namespace ApplyTrack.Api.Controllers;

/// <summary>Interviews of the signed-in user's applications.</summary>
/// <param name="service">The use-case service this controller delegates to.</param>
[ApiController]
[Route("api")]
public sealed class InterviewsController(InterviewService service) : ControllerBase
{
    /// <summary>Upcoming or past interviews of all applications.</summary>
    [HttpGet("interviews")]
    public async Task<ActionResult<IReadOnlyList<InterviewResponse>>> List(
        InterviewPeriod when,
        CancellationToken cancellationToken) =>
        Ok(await service.ListAsync(User.GetUserId(), when, cancellationToken));

    /// <summary>Adds an interview to an application.</summary>
    [HttpPost("applications/{applicationId:guid}/interviews")]
    public async Task<ActionResult<InterviewResponse>> Add(
        Guid applicationId,
        AddInterviewRequest request,
        CancellationToken cancellationToken) =>
        StatusCode(StatusCodes.Status201Created, await service.AddAsync(User.GetUserId(), applicationId, request, cancellationToken));

    /// <summary>Edits an interview.</summary>
    [HttpPut("interviews/{id:guid}")]
    public async Task<ActionResult<InterviewResponse>> Update(
        Guid id,
        SaveInterviewRequest request,
        CancellationToken cancellationToken) =>
        Ok(await service.UpdateAsync(User.GetUserId(), id, request, cancellationToken));

    /// <summary>Marks an interview as completed, cancelled or scheduled again.</summary>
    [HttpPost("interviews/{id:guid}/status")]
    public async Task<ActionResult<InterviewResponse>> SetStatus(
        Guid id,
        SetInterviewStatusRequest request,
        CancellationToken cancellationToken) =>
        Ok(await service.SetStatusAsync(User.GetUserId(), id, request, cancellationToken));

    /// <summary>Deletes an interview.</summary>
    [HttpDelete("interviews/{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await service.DeleteAsync(User.GetUserId(), id, cancellationToken);
        return NoContent();
    }

    /// <summary>The interview as an .ics file for any calendar app.</summary>
    [HttpGet("interviews/{id:guid}/calendar")]
    [Produces("text/calendar")]
    public async Task<IActionResult> Calendar(Guid id, CancellationToken cancellationToken) =>
        File(Encoding.UTF8.GetBytes(await service.GetCalendarAsync(User.GetUserId(), id, cancellationToken)), "text/calendar", "interview.ics");
}
