using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Common.Interfaces;

/// <summary>Persistence for reminder settings and for which notifications a user has read.</summary>
public interface INotificationRepository
{
    /// <summary>The user's settings, or null when they never changed them.</summary>
    Task<ReminderSettings?> FindSettingsAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>The keys of the notifications the user has read.</summary>
    Task<IReadOnlySet<string>> ListReadKeysAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>Removes the read marks from before a moment. Their notifications are no longer shown.</summary>
    Task RemoveReadBeforeAsync(Guid userId, DateTime beforeUtc, CancellationToken cancellationToken = default);

    /// <summary>Marks new settings to be inserted on the next save.</summary>
    void Add(ReminderSettings settings);

    /// <summary>Marks a read mark to be inserted on the next save.</summary>
    void Add(ReadNotification read);

    /// <summary>Saves all pending changes.</summary>
    Task SaveChangesAsync(CancellationToken cancellationToken = default);
}
