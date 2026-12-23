using System.Text;
using ApplyTrack.Application.Features.Interviews;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Tests.Application;

/// <summary>The calendar file: UTC times, escaping and line rules.</summary>
public sealed class InterviewCalendarTests
{
    private static readonly DateTime Now = new(2026, 12, 20, 8, 0, 0, DateTimeKind.Utc);

    private static string Write(string company, InterviewDetails details, out Interview interview)
    {
        var today = new DateOnly(2026, 12, 20);
        var application = JobApplication.Create(
            Guid.NewGuid(), new ApplicationDetails { Company = company, Role = "Developer" }, ApplicationStatus.Applied, today, null, today);
        interview = application.AddInterview(details);
        return InterviewCalendar.Write(application, interview, Now);
    }

    [Fact]
    public void Has_utc_times_a_stable_id_and_a_reminder_one_hour_before()
    {
        // 3:30 PM in Bangladesh is 09:30 UTC.
        var file = Write("Acme", new() { Round = InterviewRound.HrScreen, StartsAtUtc = new(2026, 12, 23, 9, 30, 0, DateTimeKind.Utc), DurationMinutes = 45, MeetingUrl = "https://meet.example/x" }, out var interview);

        var lines = file.Split("\r\n");
        Assert.Contains("DTSTART:20261223T093000Z", lines);
        Assert.Contains("DTEND:20261223T101500Z", lines);
        Assert.Contains("SUMMARY:HR screen interview: Acme", lines);
        Assert.Contains($"UID:{interview.Id}@applytrack", lines);
        Assert.Contains("LOCATION:https://meet.example/x", lines);
        Assert.Contains("TRIGGER:-PT60M", lines);
        Assert.DoesNotContain('\n', file.Replace("\r\n", "", StringComparison.Ordinal));
        Assert.EndsWith("END:VCALENDAR\r\n", file, StringComparison.Ordinal);
    }

    [Fact]
    public void Escapes_special_characters() =>
        Assert.Contains(
            """SUMMARY:Final interview: A\\B\; C\, D""",
            Write("""A\B; C, D""", new() { Round = InterviewRound.Final, StartsAtUtc = Now }, out _),
            StringComparison.Ordinal);

    [Fact]
    public void Folds_long_lines_without_cutting_bangla_letters()
    {
        var company = string.Concat(Enumerable.Repeat("বাংলাদেশ ", 10)).Trim();
        var file = Write(company, new() { StartsAtUtc = Now }, out _);

        Assert.All(file.Split("\r\n"), line => Assert.True(Encoding.UTF8.GetByteCount(line) <= 75, line));
        Assert.Contains(company, file.Replace("\r\n ", "", StringComparison.Ordinal), StringComparison.Ordinal);
    }
}
