namespace ApplyTrack.Application.Common;

/// <summary>
/// Converts between UTC (how times are stored) and Bangladesh time (how the user thinks about days).
/// </summary>
/// <remarks>
/// Bangladesh is a fixed UTC+6 with no daylight saving, so a fixed offset is exact and works
/// the same on Windows and Linux.
/// </remarks>
public static class LocalTime
{
    /// <summary>Bangladesh time minus UTC.</summary>
    public static readonly TimeSpan Offset = TimeSpan.FromHours(6);

    /// <summary>Today's date in Bangladesh.</summary>
    public static DateOnly Today(TimeProvider timeProvider) => ToLocalDate(timeProvider.GetUtcNow().UtcDateTime);

    /// <summary>The Bangladesh date and time of a stored UTC time.</summary>
    public static DateTime ToLocal(DateTime utc) => DateTime.SpecifyKind(utc + Offset, DateTimeKind.Unspecified);

    /// <summary>The Bangladesh date of a stored UTC time.</summary>
    public static DateOnly ToLocalDate(DateTime utc) => DateOnly.FromDateTime(utc + Offset);
}
