using System.Globalization;
using System.Text;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Application.Features.Interviews;

/// <summary>Writes one interview as an iCalendar (.ics) file, the format every calendar app opens (RFC 5545).</summary>
public static class InterviewCalendar
{
    /// <summary>A line may hold at most 75 bytes; longer ones continue on the next line after a space.</summary>
    private const int MaxLineBytes = 75;

    /// <summary>The file content, with a reminder one hour before the start.</summary>
    /// <param name="application">The application, for the company and role.</param>
    /// <param name="interview">The interview.</param>
    /// <param name="nowUtc">The current time (UTC).</param>
    public static string Write(JobApplication application, Interview interview, DateTime nowUtc)
    {
        var title = $"{RoundLabel(interview.Round)}: {application.Company}";
        var place = interview.Location ?? interview.MeetingUrl;

        var text = new StringBuilder();
        Line("BEGIN:VCALENDAR");
        Line("VERSION:2.0");
        Line("PRODID:-//ApplyTrack//Interviews//EN");
        Line("BEGIN:VEVENT");
        // The same id every time, so opening a newer file updates the event instead of adding a second one.
        Line($"UID:{interview.Id}@applytrack");
        Line($"DTSTAMP:{Utc(nowUtc)}");
        Line($"DTSTART:{Utc(interview.StartsAtUtc)}");
        Line($"DTEND:{Utc(interview.EndsAtUtc)}");
        Line($"SUMMARY:{Escape(title)}");
        Line($"DESCRIPTION:{Escape(string.Join("\n", new[] { application.Role, interview.MeetingUrl }.Where(v => v is not null)))}");
        if (place is not null)
        {
            Line($"LOCATION:{Escape(place)}");
        }

        if (interview.MeetingUrl is not null)
        {
            Line($"URL:{interview.MeetingUrl}");
        }

        Line("BEGIN:VALARM");
        Line("ACTION:DISPLAY");
        Line($"DESCRIPTION:{Escape(title)}");
        Line("TRIGGER:-PT60M");
        Line("END:VALARM");
        Line("END:VEVENT");
        Line("END:VCALENDAR");
        return text.ToString();

        void Line(string value) => text.Append(Fold(value)).Append("\r\n");
    }

    private static string RoundLabel(InterviewRound round) => round switch
    {
        InterviewRound.HrScreen => "HR screen interview",
        InterviewRound.Technical => "Technical interview",
        InterviewRound.SystemDesign => "System design interview",
        InterviewRound.HiringManager => "Hiring manager interview",
        InterviewRound.Final => "Final interview",
        _ => "Interview"
    };

    private static string Utc(DateTime value) => value.ToString("yyyyMMdd'T'HHmmss'Z'", CultureInfo.InvariantCulture);

    private static string Escape(string value) => value
        .Replace("\\", "\\\\", StringComparison.Ordinal)
        .Replace(";", "\\;", StringComparison.Ordinal)
        .Replace(",", "\\,", StringComparison.Ordinal)
        .Replace("\r\n", "\\n", StringComparison.Ordinal)
        .Replace("\n", "\\n", StringComparison.Ordinal)
        .Replace("\r", "\\n", StringComparison.Ordinal);

    /// <summary>Splits a long line. It counts bytes per whole character, so Bangla letters are never cut in half.</summary>
    private static string Fold(string line)
    {
        var result = new StringBuilder();
        var bytes = 0;
        foreach (var rune in line.EnumerateRunes())
        {
            if (bytes + rune.Utf8SequenceLength > MaxLineBytes)
            {
                result.Append("\r\n ");
                bytes = 1;
            }

            result.Append(rune);
            bytes += rune.Utf8SequenceLength;
        }

        return result.ToString();
    }
}
