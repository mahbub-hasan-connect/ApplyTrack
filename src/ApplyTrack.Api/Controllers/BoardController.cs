using ApplyTrack.Api.Extensions;
using ApplyTrack.Application.Features.Board;
using Microsoft.AspNetCore.Mvc;

namespace ApplyTrack.Api.Controllers;

/// <summary>The Kanban board of the signed-in user.</summary>
/// <param name="service">The use-case service this controller delegates to.</param>
[ApiController]
[Route("api/board")]
public sealed class BoardController(BoardService service) : ControllerBase
{
    /// <summary>Seven columns in status order, each with its cards.</summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<BoardColumn>>> Get(CancellationToken cancellationToken) =>
        Ok(await service.GetAsync(User.GetUserId(), cancellationToken));
}
