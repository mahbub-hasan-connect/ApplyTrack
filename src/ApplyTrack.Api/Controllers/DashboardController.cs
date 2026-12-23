using ApplyTrack.Api.Extensions;
using ApplyTrack.Application.Features.Dashboard;
using Microsoft.AspNetCore.Mvc;

namespace ApplyTrack.Api.Controllers;

/// <summary>Numbers and to-do items of the signed-in user.</summary>
/// <param name="service">The use-case service this controller delegates to.</param>
[ApiController]
[Route("api")]
public sealed class DashboardController(DashboardService service) : ControllerBase
{
    /// <summary>Totals, charts and what to do.</summary>
    [HttpGet("dashboard")]
    public async Task<ActionResult<DashboardResponse>> GetDashboard(CancellationToken cancellationToken) =>
        Ok(await service.GetDashboardAsync(User.GetUserId(), cancellationToken));

    /// <summary>Response, interview and offer rate, overall and per source.</summary>
    [HttpGet("insights")]
    public async Task<ActionResult<InsightsResponse>> GetInsights(CancellationToken cancellationToken) =>
        Ok(await service.GetInsightsAsync(User.GetUserId(), cancellationToken));
}
