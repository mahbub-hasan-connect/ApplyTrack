using ApplyTrack.Application.Common;
using ApplyTrack.Tests.Application.Fakes;

namespace ApplyTrack.Tests.Application;

public sealed class LocalTimeTests
{
    [Theory]
    [InlineData(23, 23, 30, 23)] // 17:30 UTC on the 23rd
    [InlineData(24, 0, 30, 24)] // 18:30 UTC, still the 23rd in UTC
    [InlineData(24, 5, 59, 24)] // 23:59 UTC on the 23rd
    public void Today_is_the_date_in_Bangladesh(int day, int hour, int minute, int expectedDay)
    {
        var clock = new FixedTimeProvider(new DateTime(2026, 12, day, hour, minute, 0));

        Assert.Equal(new DateOnly(2026, 12, expectedDay), LocalTime.Today(clock));
    }
}
