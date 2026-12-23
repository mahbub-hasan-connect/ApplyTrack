namespace ApplyTrack.Tests.Application.Fakes;

/// <summary>
/// A clock the test controls, so date rules can be tested at exact times
/// instead of depending on when the test runs.
/// </summary>
internal sealed class FixedTimeProvider : TimeProvider
{
    private static readonly TimeSpan BangladeshOffset = TimeSpan.FromHours(6);

    private DateTimeOffset _utcNow;

    public FixedTimeProvider(DateTime bangladeshLocalTime) => SetLocal(bangladeshLocalTime);

    public override DateTimeOffset GetUtcNow() => _utcNow;

    /// <summary>Moves the clock to a Bangladesh local time.</summary>
    public void SetLocal(DateTime bangladeshLocalTime) =>
        _utcNow = new DateTimeOffset(bangladeshLocalTime - BangladeshOffset, TimeSpan.Zero);
}
