using ApplyTrack.Domain.Common;

namespace ApplyTrack.Domain.Entities;

/// <summary>
/// Remembers that a user has read a notification. Notifications themselves are not stored: they are
/// worked out from the dates of the applications every time.
/// </summary>
public sealed class ReadNotification : BaseEntity
{
    /// <summary>Maximum length of the key.</summary>
    public const int KeyMaxLength = 100;

    // Required by EF Core to rebuild the object from the database.
    private ReadNotification()
    {
    }

    /// <summary>The owner.</summary>
    public Guid UserId { get; private set; }

    /// <summary>Which notification it was. It holds the date too, so a new date is a new notification.</summary>
    public string Key { get; private set; } = string.Empty;

    /// <summary>Marks a notification as read.</summary>
    public static ReadNotification Create(Guid userId, string key) =>
        new() { UserId = userId, Key = Guard.Required(key, "Key", KeyMaxLength) };
}
