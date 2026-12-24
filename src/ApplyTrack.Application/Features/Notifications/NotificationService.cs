using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.Notifications;

/// <summary>The user's notifications and which reminders they want.</summary>
/// <param name="applications">Stored applications; the notifications are made from their dates.</param>
/// <param name="notifications">Stored settings and read marks.</param>
/// <param name="timeProvider">Source of the current time.</param>
public sealed class NotificationService(IJobApplicationRepository applications, INotificationRepository notifications, TimeProvider timeProvider)
{
    /// <summary>The notifications of the last 30 days, the newest first.</summary>
    public async Task<IReadOnlyList<NotificationResponse>> ListAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var readKeys = await notifications.ListReadKeysAsync(userId, cancellationToken);
        return await ListAsync(userId, readKeys, cancellationToken);
    }

    /// <summary>Marks notifications as read. Keys that are unknown or already read are skipped.</summary>
    public async Task MarkReadAsync(Guid userId, MarkReadRequest request, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var readKeys = await notifications.ListReadKeysAsync(userId, cancellationToken);
        var unread = (await ListAsync(userId, readKeys, cancellationToken)).Where(n => !n.IsRead).Select(n => n.Key);
        foreach (var key in unread.Intersect(request.Keys))
        {
            notifications.Add(ReadNotification.Create(userId, key));
        }

        await notifications.SaveChangesAsync(cancellationToken);

        // A mark is made after its notification appeared, so an old mark belongs to one that is no longer shown.
        await notifications.RemoveReadBeforeAsync(userId, timeProvider.GetUtcNow().UtcDateTime.AddDays(-NotificationList.DaysShown), cancellationToken);
    }

    /// <summary>Which reminders the user wants.</summary>
    public async Task<ReminderSettingsDto> GetSettingsAsync(Guid userId, CancellationToken cancellationToken = default) =>
        ReminderSettingsDto.From(await FindSettingsAsync(userId, cancellationToken));

    /// <summary>Changes which reminders the user wants.</summary>
    public async Task<ReminderSettingsDto> UpdateSettingsAsync(Guid userId, ReminderSettingsDto request, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var settings = await notifications.FindSettingsAsync(userId, cancellationToken);
        if (settings is null)
        {
            settings = ReminderSettings.CreateDefault(userId);
            notifications.Add(settings);
        }

        settings.Update(request.Interviews, request.Deadlines, request.DeadlineDays, request.Offers, request.OfferDays, request.FollowUps, request.NoAnswer);
        await notifications.SaveChangesAsync(cancellationToken);
        return ReminderSettingsDto.From(settings);
    }

    private async Task<IReadOnlyList<NotificationResponse>> ListAsync(Guid userId, IReadOnlySet<string> readKeys, CancellationToken cancellationToken) =>
        NotificationList.From(
            await applications.ListAllAsync(userId, cancellationToken),
            await FindSettingsAsync(userId, cancellationToken),
            readKeys,
            timeProvider.GetUtcNow().UtcDateTime);

    private async Task<ReminderSettings> FindSettingsAsync(Guid userId, CancellationToken cancellationToken) =>
        await notifications.FindSettingsAsync(userId, cancellationToken) ?? ReminderSettings.CreateDefault(userId);
}
