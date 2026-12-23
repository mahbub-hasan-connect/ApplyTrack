using ApplyTrack.Application.Features.Dashboard;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;
using static ApplyTrack.Domain.Enums.ApplicationStatus;

namespace ApplyTrack.Tests.Application;

/// <summary>Which items the "What to do" panel shows, and in which group.</summary>
public sealed class WhatToDoTests
{
    private static readonly DateOnly Today = ExampleApplications.Today;
    private static readonly int[] Days = [-1, 0, 1, 7, 8];

    private static JobApplication Applied() => ExampleApplications.New("Acme", JobSource.Other, new(2026, 12, 1));

    private static void AssertGroups(WhatToDo panel)
    {
        Assert.Equal([Today.AddDays(-1)], panel.Overdue.Select(i => i.DueOn));
        Assert.Equal([Today], panel.Today.Select(i => i.DueOn));
        Assert.Equal([Today.AddDays(1), Today.AddDays(7)], panel.NextDays.Select(i => i.DueOn));
    }

    // Noon in Bangladesh on that day.
    private static DateTime NoonUtc(DateOnly day) => day.ToDateTime(new TimeOnly(6, 0), DateTimeKind.Utc);

    [Fact]
    public void Follow_ups_land_in_the_right_group()
    {
        var application = Applied();
        foreach (var day in Days)
        {
            application.AddFollowUp("Call", Today.AddDays(day));
        }

        AssertGroups(WhatToDo.From([application], Today));
    }

    [Fact]
    public void Interviews_land_in_the_right_group()
    {
        var application = Applied();
        foreach (var day in Days)
        {
            application.AddInterview(new InterviewDetails { StartsAtUtc = NoonUtc(Today.AddDays(day)) });
        }

        AssertGroups(WhatToDo.From([application], Today));
    }

    [Fact]
    public void Deadlines_and_decisions_land_in_the_right_group()
    {
        var saved = Days.Select(day => JobApplication.Create(
            Guid.NewGuid(), new ApplicationDetails { Company = "Acme", Role = "Developer", DeadlineOn = Today.AddDays(day) }, Saved, null, null, Today));
        AssertGroups(WhatToDo.From(saved, Today));

        var offered = Days.Select(day =>
        {
            var application = ExampleApplications.New("Acme", JobSource.Other, new(2026, 12, 1), (ApplicationStatus.Offer, Today));
            application.SetOffer(new OfferDetails { MonthlySalary = 1, DecideBy = Today.AddDays(day) });
            return application;
        });
        AssertGroups(WhatToDo.From(offered, Today));
    }

    [Fact]
    public void Finished_items_and_closed_applications_are_left_out()
    {
        var now = NoonUtc(Today);
        var open = Applied();
        open.AddFollowUp("Done", Today).Complete(now);
        open.AddInterview(new InterviewDetails { StartsAtUtc = NoonUtc(Today) }).SetStatus(InterviewStatus.Cancelled, null, now);

        var closed = Applied();
        closed.AddFollowUp("Call", Today);
        closed.AddInterview(new InterviewDetails { StartsAtUtc = NoonUtc(Today) });
        closed.ChangeStatus(Withdrawn, null, null, null, Today);

        var panel = WhatToDo.From([open, closed], Today);
        Assert.Empty(panel.Overdue.Concat(panel.Today).Concat(panel.NextDays));
    }

    [Fact]
    public void Items_without_a_time_come_first_within_the_day()
    {
        var application = Applied();
        application.AddInterview(new InterviewDetails { StartsAtUtc = NoonUtc(Today).AddHours(3) });
        application.AddInterview(new InterviewDetails { StartsAtUtc = NoonUtc(Today) });
        application.AddFollowUp("Call", Today);

        var items = WhatToDo.From([application], Today).Today;
        Assert.Equal([null, NoonUtc(Today), NoonUtc(Today).AddHours(3)], items.Select(i => i.StartsAtUtc));
    }

    [Fact]
    public void An_interview_after_midnight_in_bangladesh_belongs_to_the_new_day()
    {
        var application = Applied();

        // 19:00 UTC on 22 December is 1:00 AM on 23 December in Bangladesh.
        application.AddInterview(new InterviewDetails { StartsAtUtc = new DateTime(2026, 12, 22, 19, 0, 0, DateTimeKind.Utc) });
        Assert.Single(WhatToDo.From([application], Today).Today);
    }

    [Fact]
    public void An_answered_offer_is_done()
    {
        var application = JobApplication.Create(
            Guid.NewGuid(), new ApplicationDetails { Company = "Acme", Role = "Developer" }, ApplicationStatus.Offer, Today, null, Today);
        application.SetOffer(new OfferDetails { MonthlySalary = 1, DecideBy = Today });
        Assert.Single(WhatToDo.From([application], Today).Today);

        application.AnswerOffer(OfferAnswer.Accepted, Today);
        Assert.Empty(WhatToDo.From([application], Today).Today);
    }
}
