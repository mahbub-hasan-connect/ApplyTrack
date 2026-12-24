using ApplyTrack.Application.Features.Calendar;
using ApplyTrack.Application.Features.Notifications;
using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;
using static ApplyTrack.Domain.Enums.ApplicationStatus;

namespace ApplyTrack.Tests.Application;

/// <summary>Which notifications the dates of the applications give, and when. Also what the calendar shows.</summary>
public sealed class NotificationListTests
{
    private static readonly DateOnly Today = ExampleApplications.Today;

    // Noon in Bangladesh.
    private static readonly DateTime Now = At(Today, 12);

    private static readonly ReminderSettings AllOn = ReminderSettings.CreateDefault(Guid.NewGuid());

    /// <summary>An hour of a day in Bangladesh, as UTC.</summary>
    private static DateTime At(DateOnly day, int hour) => day.ToDateTime(new TimeOnly(hour, 0), DateTimeKind.Utc).AddHours(-6);

    private static JobApplication Applied(DateOnly? on = null) => ExampleApplications.New("Acme", JobSource.Other, on ?? Today.AddDays(-3));

    private static JobApplication SavedUntil(DateOnly deadline) =>
        JobApplication.Create(Guid.NewGuid(), new ApplicationDetails { Company = "Acme", Role = "Developer", DeadlineOn = deadline }, Saved, null, null, Today);

    private static JobApplication OfferedUntil(DateOnly decideBy)
    {
        var application = JobApplication.Create(Guid.NewGuid(), new ApplicationDetails { Company = "Acme", Role = "Developer" }, ApplicationStatus.Offer, Today, null, Today);
        application.SetOffer(new OfferDetails { MonthlySalary = 1, DecideBy = decideBy });
        return application;
    }

    private static IReadOnlyList<NotificationResponse> List(JobApplication application, ReminderSettings? settings = null, params string[] read) =>
        NotificationList.From([application], settings ?? AllOn, read.ToHashSet(), Now);

    private static ReminderSettings Settings(bool on = true, int days = 5)
    {
        var settings = ReminderSettings.CreateDefault(Guid.NewGuid());
        settings.Update(on, on, days, on, days, on, on);
        return settings;
    }

    [Fact]
    public void An_interview_reminds_one_day_and_one_hour_before()
    {
        var application = Applied();
        application.AddInterview(new InterviewDetails { StartsAtUtc = Now.AddMinutes(30) });

        Assert.Equal(
            [(NotificationKind.InterviewHour, Now.AddMinutes(-30)), (NotificationKind.InterviewDay, Now.AddMinutes(30).AddDays(-1))],
            List(application).Select(n => (n.Kind, n.AtUtc)));
    }

    [Fact]
    public void A_reminder_appears_only_when_its_time_has_come()
    {
        var application = Applied();
        application.AddInterview(new InterviewDetails { StartsAtUtc = Now.AddDays(1).AddMinutes(1) });
        application.AddFollowUp("Call", Today.AddDays(1));

        Assert.Empty(List(application));
    }

    [Fact]
    public void A_cancelled_interview_and_one_of_a_closed_application_do_not_remind()
    {
        var application = Applied();
        application.AddInterview(new InterviewDetails { StartsAtUtc = Now }).SetStatus(InterviewStatus.Cancelled, null, Now);
        Assert.Empty(List(application));

        var closed = Applied();
        closed.AddInterview(new InterviewDetails { StartsAtUtc = Now });
        closed.ChangeStatus(Rejected, null, null, null, Today);
        Assert.Equal(NotificationKind.Moved, Assert.Single(List(closed)).Kind);
    }

    [Theory]
    [InlineData(5, true)]
    [InlineData(6, false)]
    public void A_deadline_and_an_offer_remind_five_days_before_at_nine(int daysLeft, bool shown)
    {
        var day = Today.AddDays(daysLeft);
        foreach (var application in new[] { SavedUntil(day), OfferedUntil(day) })
        {
            Assert.Equal(shown ? [At(day.AddDays(-5), 9)] : [], List(application).Select(n => n.AtUtc));
        }
    }

    [Fact]
    public void The_number_of_days_can_be_changed()
    {
        Assert.Single(List(SavedUntil(Today.AddDays(6)), Settings(days: 7)));
        Assert.Empty(List(SavedUntil(Today.AddDays(5)), Settings(days: 2)));
        Assert.Throws<DomainException>(() => Settings(days: 0));
        Assert.Throws<DomainException>(() => Settings(days: 15));
    }

    [Fact]
    public void A_follow_up_reminds_on_its_day_until_it_is_done()
    {
        var application = Applied();
        var followUp = application.AddFollowUp("Call", Today);
        Assert.Equal((NotificationKind.FollowUp, "Call", At(Today, 9)), List(application).Select(n => (n.Kind, n.Title, n.AtUtc)).Single());

        followUp.Complete(Now);
        Assert.Empty(List(application));
    }

    [Theory]
    [InlineData(14, false)]
    [InlineData(15, true)]
    public void No_answer_is_told_after_fourteen_days(int days, bool shown) =>
        Assert.Equal(shown, List(Applied(Today.AddDays(-days))).Any(n => n.Kind == NotificationKind.NoAnswer));

    [Fact]
    public void A_move_is_shown_on_its_own_day_and_is_never_new()
    {
        var application = Applied(Today.AddDays(-9));
        application.ChangeStatus(ApplicationStatus.Interview, Today.AddDays(-4), null, null, Today);

        var moved = Assert.Single(List(application));
        Assert.Equal((NotificationKind.Moved, ApplicationStatus.Interview, At(Today.AddDays(-4), 9), true), (moved.Kind, moved.Status, moved.AtUtc, moved.IsRead));
    }

    [Fact]
    public void Everything_can_be_turned_off()
    {
        var application = Applied(Today.AddDays(-20));
        application.AddInterview(new InterviewDetails { StartsAtUtc = Now });
        application.AddFollowUp("Call", Today);

        Assert.Equal(4, List(application).Count);
        Assert.Empty(List(application, Settings(on: false)));
        Assert.Empty(List(SavedUntil(Today), Settings(on: false)));
        Assert.Empty(List(OfferedUntil(Today), Settings(on: false)));
    }

    [Fact]
    public void A_read_one_stays_read_until_its_date_changes()
    {
        var application = Applied();
        var followUp = application.AddFollowUp("Call", Today);
        var key = List(application).Single().Key;
        Assert.True(List(application, null, key).Single().IsRead);

        followUp.Update("Call", Today.AddDays(-1));
        Assert.False(List(application, null, key).Single().IsRead);
    }

    [Fact]
    public void Keys_fit_in_their_column()
    {
        var application = Applied(Today.AddDays(-20));
        application.AddInterview(new InterviewDetails { StartsAtUtc = Now });
        application.AddFollowUp("Call", Today);
        Assert.All(List(application), n => Assert.InRange(n.Key.Length, 1, ReadNotification.KeyMaxLength));
    }

    [Fact]
    public void The_calendar_shows_every_date_and_what_is_done()
    {
        var application = OfferedUntil(Today.AddDays(2));
        application.AddInterview(new InterviewDetails { StartsAtUtc = Now }).SetStatus(InterviewStatus.Completed, null, Now);
        application.AddInterview(new InterviewDetails { StartsAtUtc = Now }).SetStatus(InterviewStatus.Cancelled, null, Now);
        application.AddFollowUp("Call", Today.AddDays(1));

        var entries = CalendarService.From([application, SavedUntil(Today.AddDays(3))]);

        Assert.Equal(
            [(CalendarKind.Interview, true), (CalendarKind.FollowUp, false), (CalendarKind.Offer, false), (CalendarKind.Deadline, false)],
            entries.Select(e => (e.Kind, e.IsDone)));

        application.AnswerOffer(OfferAnswer.Declined, Today);
        application.ChangeStatus(Withdrawn, null, null, null, Today);
        Assert.Equal([CalendarKind.Interview, CalendarKind.Offer], CalendarService.From([application]).Where(e => e.IsDone).Select(e => e.Kind));
        Assert.Equal(2, CalendarService.From([application]).Count);
    }
}
