using ApplyTrack.Api.Extensions;
using ApplyTrack.Application.Features.Calendar;
using ApplyTrack.Application.Features.Notifications;
using Microsoft.AspNetCore.Mvc;

namespace ApplyTrack.Api.Controllers;

/// <summary>The signed-in user's notifications, reminder settings and calendar.</summary>
/// <param name="service">Notifications and settings.</param>
/// <param name="calendar">The calendar.</param>
[ApiController]
[Route("api")]
public sealed class NotificationsController(NotificationService service, CalendarService calendar) : ControllerBase
{
    /// <summary>The notifications of the last 30 days, the newest first.</summary>
    [HttpGet("notifications")]
    public async Task<ActionResult<IReadOnlyList<NotificationResponse>>> List(CancellationToken cancellationToken) =>
        Ok(await service.ListAsync(User.GetUserId(), cancellationToken));

    /// <summary>Marks notifications as read.</summary>
    [HttpPost("notifications/read")]
    public async Task<IActionResult> MarkRead(MarkReadRequest request, CancellationToken cancellationToken)
    {
        await service.MarkReadAsync(User.GetUserId(), request, cancellationToken);
        return NoContent();
    }

    /// <summary>Which reminders the user wants.</summary>
    [HttpGet("reminder-settings")]
    public async Task<ActionResult<ReminderSettingsDto>> GetSettings(CancellationToken cancellationToken) =>
        Ok(await service.GetSettingsAsync(User.GetUserId(), cancellationToken));

    /// <summary>Changes which reminders the user wants.</summary>
    [HttpPut("reminder-settings")]
    public async Task<ActionResult<ReminderSettingsDto>> UpdateSettings(ReminderSettingsDto request, CancellationToken cancellationToken) =>
        Ok(await service.UpdateSettingsAsync(User.GetUserId(), request, cancellationToken));

    /// <summary>Every interview, deadline, offer answer and follow-up, also past ones.</summary>
    [HttpGet("calendar")]
    public async Task<ActionResult<IReadOnlyList<CalendarEntry>>> GetCalendar(CancellationToken cancellationToken) =>
        Ok(await calendar.ListAsync(User.GetUserId(), cancellationToken));
}
