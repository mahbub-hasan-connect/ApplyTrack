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
    /// <summary>The weekly chart is never shorter than this.</summary>
    public const int MinWeeks = 8;

    /// <summary>The weekly chart is never longer than this (ten years), also when somebody types a very old date.</summary>
    public const int MaxWeeks = 520;

    private static readonly ApplicationStatus[] Answers =
        [ApplicationStatus.Assessment, ApplicationStatus.Interview, ApplicationStatus.Offer, ApplicationStatus.Rejected];

    private static readonly ApplicationStatus[] InterviewOrLater = [ApplicationStatus.Interview, ApplicationStatus.Offer];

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
            submitted.Count(a => FirstReached(a, Answers) is not null),
            submitted.Count(a => ReachedInterview(a)),
            submitted.Count(a => FirstReached(a, [ApplicationStatus.Offer]) is not null));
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

    /// <summary>
    /// What happened in each week, from the first week with something in it until this one, and at least eight weeks.
    /// An answer and an interview count once per application, in the week it first happened, so the sums are the same as in <see cref="From"/>.
    /// A week starts on Sunday.
    /// </summary>
    /// <param name="applications">The applications to count.</param>
    /// <param name="addedOn">The day an application was added.</param>
    /// <param name="today">Today's date.</param>
    public static IReadOnlyList<WeekNumbers> PerWeek(
        IReadOnlyCollection<JobApplication> applications,
        Func<JobApplication, DateOnly> addedOn,
        DateOnly today)
    {
        var sent = applications.Where(a => a.AppliedOn is not null).ToList();
        var added = CountByWeek(applications.Select(a => (DateOnly?)addedOn(a)));
        var applied = CountByWeek(sent.Select(a => a.AppliedOn));
        var answered = CountByWeek(sent.Select(a => FirstReached(a, Answers)));
        var interviewed = CountByWeek(sent.Select(a => FirstReached(a, InterviewOrLater)));

        var thisWeek = WeekStart(today);
        var first = added.Keys.Concat(applied.Keys).Append(thisWeek.AddDays(-(MinWeeks - 1) * DaysPerWeek)).Min();
        var weeks = Math.Min(MaxWeeks, ((thisWeek.DayNumber - first.DayNumber) / DaysPerWeek) + 1);

        return Enumerable.Range(0, weeks)
            .Select(i => thisWeek.AddDays((i - weeks + 1) * DaysPerWeek))
            .Select(week => new WeekNumbers(
                week, added.GetValueOrDefault(week), applied.GetValueOrDefault(week), answered.GetValueOrDefault(week), interviewed.GetValueOrDefault(week)))
            .ToList();
    }

    /// <summary>
    /// The usual number of days between applying and the first answer: half of the answers were faster, half slower.
    /// Null when nothing was answered.
    /// </summary>
    public static int? UsualDaysToAnswer(IEnumerable<JobApplication> applications)
    {
        var days = applications
            .Where(a => a.AppliedOn is not null)
            .Select(a => FirstReached(a, Answers)?.DayNumber - a.AppliedOn!.Value.DayNumber)
            .OfType<int>()
            .Order()
            .ToList();
        return days.Count == 0 ? null : (days[(days.Count - 1) / 2] + days[days.Count / 2] + 1) / 2;
    }

    private static Dictionary<DateOnly, int> CountByWeek(IEnumerable<DateOnly?> days) =>
        days.OfType<DateOnly>().CountBy(WeekStart).ToDictionary();

    private static DateOnly WeekStart(DateOnly date) => date.AddDays(-(int)date.DayOfWeek);

    /// <summary>True when the application came to an interview or an offer.</summary>
    public static bool ReachedInterview(JobApplication application) => FirstReached(application, InterviewOrLater) is not null;

    private static DateOnly? FirstReached(JobApplication application, ApplicationStatus[] statuses) =>
        application.Timeline.FirstOrDefault(change => statuses.Contains(change.ToStatus))?.OccurredOn;

    private decimal? Rate(int part) =>
        Submitted == 0 ? null : Math.Round(100m * part / Submitted, 1, MidpointRounding.AwayFromZero);
}

/// <summary>What happened in one week.</summary>
/// <param name="StartsOn">The Sunday the week starts on.</param>
/// <param name="Added">Applications that were added.</param>
/// <param name="Applied">Applications that were sent.</param>
/// <param name="Answered">Applications that got their first answer.</param>
/// <param name="Interviewed">Applications that first came to an interview or an offer.</param>
public sealed record WeekNumbers(DateOnly StartsOn, int Added, int Applied, int Answered, int Interviewed);
