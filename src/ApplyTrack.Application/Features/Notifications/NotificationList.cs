using ApplyTrack.Application.Common;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Application.Features.Notifications;

/// <summary>Works out the notifications from the dates of the applications. Nothing is sent or stored.</summary>
public static class NotificationList
{
    /// <summary>Older notifications are not shown.</summary>
    public const int DaysShown = 30;

    private const int DaysToWait = 14;

    /// <summary>Reminders without a time of their own appear at this hour in Bangladesh.</summary>
    private static readonly TimeOnly Morning = new(9, 0);

    /// <summary>Everything from the last 30 days until now, the newest first.</summary>
    /// <param name="applications">All applications of the user.</param>
    /// <param name="settings">Which reminders the user wants.</param>
    /// <param name="readKeys">The notifications the user has read.</param>
    /// <param name="nowUtc">The current time (UTC).</param>
    public static IReadOnlyList<NotificationResponse> From(
        IEnumerable<JobApplication> applications,
        ReminderSettings settings,
        IReadOnlySet<string> readKeys,
        DateTime nowUtc)
    {
        ArgumentNullException.ThrowIfNull(settings);
        ArgumentNullException.ThrowIfNull(readKeys);

        return applications
            .SelectMany(a => Reminders(a, settings).Concat(Moves(a)))
            .Where(n => n.AtUtc <= nowUtc && n.AtUtc > nowUtc.AddDays(-DaysShown))
            .Select(n => n.IsRead ? n : n with { IsRead = readKeys.Contains(n.Key) })
            .OrderByDescending(n => n.AtUtc)
            .ThenBy(n => n.Company, StringComparer.OrdinalIgnoreCase)
            .ThenBy(n => n.Key, StringComparer.Ordinal)
            .ToList();
    }

    private static IEnumerable<NotificationResponse> Reminders(JobApplication a, ReminderSettings settings)
    {
        if (settings.Interviews)
        {
            foreach (var notification in a.Interviews.SelectMany(i => ForInterview(a, i)))
            {
                yield return notification;
            }
        }

        if (a.IsClosed)
        {
            yield break;
        }

        if (settings.Deadlines && a.Status == ApplicationStatus.Saved && a.DeadlineOn is { } deadline)
        {
            var at = Later(MorningOf(deadline.AddDays(-settings.DeadlineDays)), a.CreatedAtUtc);
            if (LocalTime.ToLocalDate(at) <= deadline)
            {
                yield return New(a, NotificationKind.Deadline, $"deadline:{a.Id:N}:{deadline:yyyyMMdd}", at) with { DueOn = deadline };
            }
        }

        if (settings.Offers && a.Status == ApplicationStatus.Offer && a.Offer is { Answer: OfferAnswer.Pending, DecideBy: { } decideBy } offer)
        {
            var at = Later(MorningOf(decideBy.AddDays(-settings.OfferDays)), offer.CreatedAtUtc);
            if (LocalTime.ToLocalDate(at) <= decideBy)
            {
                yield return New(a, NotificationKind.Offer, $"offer:{a.Id:N}:{decideBy:yyyyMMdd}", at) with { DueOn = decideBy };
            }
        }

        if (settings.FollowUps)
        {
            foreach (var followUp in a.FollowUps.Where(f => f.DoneAtUtc is null))
            {
                yield return New(a, NotificationKind.FollowUp, $"follow-up:{followUp.Id:N}:{followUp.DueOn:yyyyMMdd}", Later(MorningOf(followUp.DueOn), followUp.CreatedAtUtc))
                    with { DueOn = followUp.DueOn, Title = followUp.Title };
            }
        }

        if (settings.NoAnswer && a is { Status: ApplicationStatus.Applied, AppliedOn: { } appliedOn })
        {
            yield return New(a, NotificationKind.NoAnswer, $"no-answer:{a.Id:N}:{appliedOn:yyyyMMdd}", Later(MorningOf(appliedOn.AddDays(DaysToWait + 1)), a.CreatedAtUtc));
        }
    }

    private static IEnumerable<NotificationResponse> ForInterview(JobApplication a, Interview i)
    {
        // A planned interview of a closed application will not happen.
        if (i.Status == InterviewStatus.Cancelled || (i.Status == InterviewStatus.Scheduled && a.IsClosed))
        {
            yield break;
        }

        // The start time is in the key, so a new time reminds again.
        var key = $"{i.Id:N}:{i.StartsAtUtc:yyyyMMddHHmm}";
        var dayBefore = i.StartsAtUtc.AddDays(-1);
        if (i.CreatedAtUtc <= dayBefore)
        {
            yield return WithInterview(New(a, NotificationKind.InterviewDay, $"interview-day:{key}", dayBefore), i);
        }

        // An interview that was entered afterwards needs no reminder.
        var hourBefore = Later(i.StartsAtUtc.AddHours(-1), i.CreatedAtUtc);
        if (hourBefore < i.StartsAtUtc)
        {
            yield return WithInterview(New(a, NotificationKind.InterviewHour, $"interview-hour:{key}", hourBefore), i);
        }
    }

    private static IEnumerable<NotificationResponse> Moves(JobApplication a) =>
        a.Timeline.Where(change => change.FromStatus is not null).Select(change =>
            New(a, NotificationKind.Moved, $"moved:{change.Id:N}", MovedAt(change)) with
            {
                IsRead = true,
                Status = change.ToStatus,
                DueOn = change.ToStatus == ApplicationStatus.Offer && a.Status == ApplicationStatus.Offer && a.Offer is { Answer: OfferAnswer.Pending } offer ? offer.DecideBy : null
            });

    /// <summary>The moment it was entered, or the morning of its day when it was entered later.</summary>
    private static DateTime MovedAt(StatusChange change) =>
        change.OccurredOn == LocalTime.ToLocalDate(change.CreatedAtUtc) ? change.CreatedAtUtc : MorningOf(change.OccurredOn);

    private static NotificationResponse New(JobApplication a, NotificationKind kind, string key, DateTime atUtc) =>
        new(key, kind, atUtc, IsRead: false, a.Id, a.Company, a.Role, a.AppliedOn);

    private static NotificationResponse WithInterview(NotificationResponse notification, Interview i) =>
        notification with { StartsAtUtc = i.StartsAtUtc, Round = i.Round, Mode = i.Mode, Location = i.Location };

    private static DateTime MorningOf(DateOnly day) => day.ToDateTime(Morning, DateTimeKind.Utc) - LocalTime.Offset;

    /// <summary>A reminder cannot be older than what it is about.</summary>
    private static DateTime Later(DateTime planned, DateTime created) => planned > created ? planned : created;
}
