using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Domain.Services;

/// <summary>
/// How far the submitted applications came. This is the only place that defines these numbers;
/// the dashboard and the insights page both use it.
/// </summary>
/// <param name="Submitted">Applications with an apply date.</param>
/// <param name="Responded">Submitted ones that got any answer. A rejection is an answer.</param>
/// <param name="Interviewed">Submitted ones that reached an interview or an offer.</param>
/// <param name="Offered">Submitted ones that reached an offer.</param>
public sealed record ApplicationMetrics(int Submitted, int Responded, int Interviewed, int Offered)
{
    /// <summary>Number of weeks in the weekly chart.</summary>
    public const int Weeks = 8;

    private const int DaysPerWeek = 7;

    /// <summary>Responded out of submitted, in percent. Null when nothing was submitted.</summary>
    public decimal? ResponseRate => Rate(Responded);

    /// <summary>Interviewed out of submitted, in percent. Null when nothing was submitted.</summary>
    public decimal? InterviewRate => Rate(Interviewed);

    /// <summary>Offered out of submitted, in percent. Null when nothing was submitted.</summary>
    public decimal? OfferRate => Rate(Offered);

    /// <summary>Counts these applications. The ones never submitted are left out.</summary>
    public static ApplicationMetrics From(IEnumerable<JobApplication> applications)
    {
        var submitted = applications.Where(a => a.AppliedOn is not null).ToList();
        return new ApplicationMetrics(
            submitted.Count,
            submitted.Count(a => Reached(a, ApplicationStatus.Assessment, ApplicationStatus.Interview, ApplicationStatus.Offer, ApplicationStatus.Rejected)),
            submitted.Count(a => Reached(a, ApplicationStatus.Interview, ApplicationStatus.Offer)),
            submitted.Count(a => Reached(a, ApplicationStatus.Offer)));
    }

    /// <summary>The same numbers per source, the best response rate first. Sources without a submitted application are left out.</summary>
    public static IReadOnlyList<(JobSource Source, ApplicationMetrics Metrics)> BySource(IEnumerable<JobApplication> applications) =>
        applications
            .GroupBy(a => a.Source)
            .Select(group => (Source: group.Key, Metrics: From(group)))
            .Where(row => row.Metrics.Submitted > 0)
            .OrderByDescending(row => row.Metrics.ResponseRate)
            .ThenByDescending(row => row.Metrics.Submitted)
            .ThenBy(row => row.Source.ToString(), StringComparer.Ordinal)
            .ToList();

    /// <summary>Submitted applications per week, for the last eight weeks including this one. A week starts on Sunday.</summary>
    public static IReadOnlyList<(DateOnly StartsOn, int Count)> PerWeek(IEnumerable<JobApplication> applications, DateOnly today)
    {
        var countByWeek = applications
            .Where(a => a.AppliedOn is not null)
            .CountBy(a => WeekStart(a.AppliedOn!.Value))
            .ToDictionary();
        var thisWeek = WeekStart(today);

        return Enumerable.Range(0, Weeks)
            .Select(i => thisWeek.AddDays((i - Weeks + 1) * DaysPerWeek))
            .Select(week => (week, countByWeek.GetValueOrDefault(week)))
            .ToList();
    }

    private static DateOnly WeekStart(DateOnly date) => date.AddDays(-(int)date.DayOfWeek);

    private static bool Reached(JobApplication application, params ApplicationStatus[] statuses) =>
        application.Timeline.Any(change => statuses.Contains(change.ToStatus));

    private decimal? Rate(int part) =>
        Submitted == 0 ? null : Math.Round(100m * part / Submitted, 1, MidpointRounding.AwayFromZero);
}
