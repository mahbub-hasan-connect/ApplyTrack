using ApplyTrack.Domain.Enums;
using ApplyTrack.Domain.Services;

namespace ApplyTrack.Tests.Domain;

/// <summary>The numbers of the dashboard and the insights page.</summary>
public sealed class ApplicationMetricsTests
{
    [Fact]
    public void Worked_example_gives_the_agreed_numbers()
    {
        var metrics = ApplicationMetrics.From(ExampleApplications.All());

        Assert.Equal(new ApplicationMetrics(6, 5, 3, 1), metrics);
        Assert.Equal((83.3m, 50.0m, 16.7m), (metrics.ResponseRate, metrics.InterviewRate, metrics.OfferRate));
    }

    [Fact]
    public void Rates_are_empty_when_nothing_was_submitted()
    {
        var metrics = ApplicationMetrics.From([ExampleApplications.New("A", JobSource.Email, null)]);
        Assert.Equal((0, null, null, null), (metrics.Submitted, metrics.ResponseRate, metrics.InterviewRate, metrics.OfferRate));
    }

    [Fact]
    public void Sources_are_sorted_by_response_rate_then_submitted()
    {
        var rows = ApplicationMetrics.BySource(ExampleApplications.All());

        Assert.Equal([JobSource.Bdjobs, JobSource.Referral, JobSource.LinkedIn], rows.Select(r => r.Source));
        Assert.Equal([100m, 100m, 66.7m], rows.Select(r => r.Metrics.ResponseRate!.Value));
        Assert.Equal([2, 1, 3], rows.Select(r => r.Metrics.Submitted));
    }

    [Fact]
    public void Weekly_chart_shows_eight_weeks_with_the_empty_ones()
    {
        var weeks = ApplicationMetrics.PerWeek(ExampleApplications.All(), _ => new(2026, 12, 14), ExampleApplications.Today);

        Assert.Equal(new DateOnly(2026, 11, 1), weeks[0].StartsOn);
        Assert.Equal(new DateOnly(2026, 12, 20), weeks[^1].StartsOn);
        Assert.Equal([0, 0, 0, 0, 3, 1, 1, 1], weeks.Select(w => w.Applied));
        Assert.Equal([0, 0, 0, 0, 0, 3, 2, 0], weeks.Select(w => w.Answered));
        Assert.Equal([0, 0, 0, 0, 0, 2, 1, 0], weeks.Select(w => w.Interviewed));
        Assert.Equal([0, 0, 0, 0, 0, 0, 8, 0], weeks.Select(w => w.Added));
    }

    [Fact]
    public void A_week_starts_on_sunday()
    {
        var saturday = ExampleApplications.New("A", JobSource.Other, new(2026, 12, 19));
        var sunday = ExampleApplications.New("B", JobSource.Other, new(2026, 12, 20));

        // Today is a Sunday, so the new week has just begun.
        var weeks = ApplicationMetrics.PerWeek([saturday, sunday], a => a.AppliedOn!.Value, new(2026, 12, 20));
        Assert.Equal(new WeekNumbers(new(2026, 12, 20), 1, 1, 0, 0), weeks[^1]);
        Assert.Equal(new WeekNumbers(new(2026, 12, 13), 1, 1, 0, 0), weeks[^2]);
    }

    [Fact]
    public void Weekly_numbers_go_back_to_the_first_application_but_not_forever()
    {
        var old = ExampleApplications.New("A", JobSource.Other, new(2026, 1, 1));
        var typo = ExampleApplications.New("B", JobSource.Other, new(2000, 1, 1));

        Assert.Equal(new DateOnly(2025, 12, 28), ApplicationMetrics.PerWeek([old], _ => ExampleApplications.Today, ExampleApplications.Today)[0].StartsOn);
        Assert.Equal(ApplicationMetrics.MaxWeeks, ApplicationMetrics.PerWeek([old, typo], _ => ExampleApplications.Today, ExampleApplications.Today).Count);
    }

    [Fact]
    public void Usual_time_to_an_answer_is_the_middle_one()
    {
        // Answers after 3, 8, 6, 8 and 6 days.
        Assert.Equal(6, ApplicationMetrics.UsualDaysToAnswer(ExampleApplications.All()));
        Assert.Null(ApplicationMetrics.UsualDaysToAnswer([ExampleApplications.New("A", JobSource.Other, new(2026, 12, 1))]));
    }
}
