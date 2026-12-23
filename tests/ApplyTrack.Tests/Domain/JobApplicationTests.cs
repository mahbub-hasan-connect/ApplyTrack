using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;
using static ApplyTrack.Domain.Enums.ApplicationStatus;

namespace ApplyTrack.Tests.Domain;

/// <summary>The status, date and field rules of an application.</summary>
public sealed class JobApplicationTests
{
    private static readonly DateOnly Today = new(2026, 12, 23);
    private static readonly ApplicationDetails Details = new() { Company = "Acme", Role = "Developer" };

    private static DateOnly Dec(int day) => new(2026, 12, day);

    private static JobApplication Saved() => JobApplication.Create(Guid.NewGuid(), Details, ApplicationStatus.Saved, null, null, Today);

    private static JobApplication Applied(int day) => JobApplication.Create(Guid.NewGuid(), Details, ApplicationStatus.Applied, Dec(day), null, Today);

    private static void Move(JobApplication application, ApplicationStatus to, int? day = null, int? appliedDay = null) =>
        application.ChangeStatus(to, day is { } d ? Dec(d) : null, appliedDay is { } a ? Dec(a) : null, null, Today);

    private static void Undo(JobApplication application) => application.UndoLastChange(application.Timeline[^1].Id);

    private static string Error(Action action) => Assert.Throws<DomainException>(action).Message;

    // ---- Creating ------------------------------------------------------------

    [Fact]
    public void New_saved_application_has_no_apply_date_and_starts_its_timeline_today()
    {
        var application = Saved();

        Assert.Null(application.AppliedOn);
        var row = Assert.Single(application.Timeline);
        Assert.Equal((1, null, ApplicationStatus.Saved, Today), (row.Sequence, row.FromStatus, row.ToStatus, row.OccurredOn));
    }

    [Fact]
    public void New_applied_application_uses_the_apply_date_in_its_timeline() =>
        Assert.Equal(Dec(5), Assert.Single(Applied(5).Timeline).OccurredOn);

    [Theory]
    [InlineData(Assessment)]
    [InlineData(ApplicationStatus.Interview)]
    [InlineData(ApplicationStatus.Offer)]
    [InlineData(Rejected)]
    public void New_application_can_start_in_a_later_status(ApplicationStatus status)
    {
        var withDate = JobApplication.Create(Guid.NewGuid(), Details, status, Dec(1), Dec(10), Today);
        var withoutDate = JobApplication.Create(Guid.NewGuid(), Details, status, Dec(1), null, Today);

        Assert.Equal(Dec(1), withDate.AppliedOn);
        Assert.Equal(Dec(10), withDate.Timeline[0].OccurredOn);
        Assert.Equal(Today, withoutDate.Timeline[0].OccurredOn);
    }

    [Fact]
    public void New_application_refuses_wrong_starts()
    {
        JobApplication Create(ApplicationStatus status, DateOnly? applied, DateOnly? on = null) =>
            JobApplication.Create(Guid.NewGuid(), Details, status, applied, on, Today);

        Assert.Equal("A new application cannot start as Withdrawn.", Error(() => Create(Withdrawn, Dec(1))));
        Assert.Equal("Apply date is required.", Error(() => Create(ApplicationStatus.Applied, null)));
        Assert.Equal("A saved application has no apply date yet.", Error(() => Create(ApplicationStatus.Saved, Dec(1))));
        Assert.Equal("Apply date cannot be in the future.", Error(() => Create(ApplicationStatus.Applied, Dec(24))));
        Assert.Equal("Status date cannot be in the future.", Error(() => Create(ApplicationStatus.Interview, Dec(1), Dec(24))));
        Assert.Equal("The apply date cannot be after the status date.", Error(() => Create(ApplicationStatus.Interview, Dec(10), Dec(9))));
    }

    // ---- Changing the status ---------------------------------------------------

    [Fact]
    public void Every_move_between_statuses_after_applying_is_allowed_except_to_Saved_and_to_itself()
    {
        foreach (var from in Enum.GetValues<ApplicationStatus>().Where(s => s != ApplicationStatus.Saved))
        {
            foreach (var to in Enum.GetValues<ApplicationStatus>())
            {
                var application = Applied(1);
                if (from != ApplicationStatus.Applied)
                {
                    Move(application, from);
                }

                if (to == ApplicationStatus.Saved)
                {
                    Assert.Equal("Use undo to go back to Saved.", Error(() => Move(application, to)));
                }
                else if (to == from)
                {
                    Assert.Equal($"It is already {from}.", Error(() => Move(application, to)));
                }
                else
                {
                    Move(application, to);
                    Assert.Equal(to, application.Status);
                }
            }
        }
    }

    [Fact]
    public void Saved_cannot_be_rejected_even_after_withdrawing_it()
    {
        var application = Saved();
        Assert.Equal("Mark it as Applied before Rejected.", Error(() => Move(application, Rejected)));

        Move(application, Withdrawn);
        Assert.Null(application.AppliedOn);
        Assert.Equal("Mark it as Applied before Rejected.", Error(() => Move(application, Rejected)));
    }

    [Fact]
    public void Moving_saved_to_applied_sets_one_date_for_both()
    {
        var byDefault = Saved();
        Move(byDefault, ApplicationStatus.Applied);
        Assert.Equal((Today, Today), (byDefault.AppliedOn!.Value, byDefault.Timeline[^1].OccurredOn));

        // Earlier than the day it was saved is fine: people often add a job after applying.
        var earlier = Saved();
        Move(earlier, ApplicationStatus.Applied, appliedDay: 20);
        Assert.Equal((Dec(20), Dec(20)), (earlier.AppliedOn!.Value, earlier.Timeline[^1].OccurredOn));

        Assert.Equal("The apply date and the status date must be the same.",
            Error(() => Move(Saved(), ApplicationStatus.Applied, day: 21, appliedDay: 20)));
    }

    [Fact]
    public void Jumping_from_saved_to_interview_can_have_an_earlier_apply_date()
    {
        var application = Saved();
        Move(application, ApplicationStatus.Interview, day: 20, appliedDay: 12);

        Assert.Equal(Dec(12), application.AppliedOn);
        Assert.Equal(Dec(20), application.Timeline[^1].OccurredOn);
        Assert.Equal("The apply date cannot be after the status date.", Error(() => Move(Saved(), ApplicationStatus.Interview, day: 12, appliedDay: 20)));
    }

    [Fact]
    public void Change_date_cannot_be_in_the_future_or_before_the_last_change()
    {
        var application = Applied(10);

        Assert.Equal("Status date cannot be in the future.", Error(() => Move(application, ApplicationStatus.Interview, day: 24)));
        Assert.Equal("The date cannot be before the last status change (10 Dec 2026).", Error(() => Move(application, ApplicationStatus.Interview, day: 9)));
        Move(application, ApplicationStatus.Interview, day: 10);
        Assert.Equal([1, 2], application.Timeline.Select(c => c.Sequence));
    }

    [Fact]
    public void Apply_date_is_refused_when_the_application_was_already_sent() =>
        Assert.Contains("editing the application", Error(() => Move(Applied(10), ApplicationStatus.Interview, appliedDay: 11)));

    [Fact]
    public void Closed_application_can_be_reopened_and_keeps_its_apply_date()
    {
        var application = Applied(1);
        Move(application, Rejected);
        Assert.True(application.IsClosed);

        Move(application, ApplicationStatus.Interview);
        Assert.False(application.IsClosed);
        Assert.Equal(Dec(1), application.AppliedOn);
    }

    // ---- Undo --------------------------------------------------------------------

    [Fact]
    public void Undo_goes_back_one_step()
    {
        var application = Applied(1);
        Move(application, ApplicationStatus.Interview);
        Undo(application);

        Assert.Equal(ApplicationStatus.Applied, application.Status);
        Assert.Equal(Dec(1), application.AppliedOn);
        Assert.Single(application.Timeline);
    }

    [Fact]
    public void Undo_to_saved_clears_the_apply_date()
    {
        var application = Saved();
        Move(application, ApplicationStatus.Interview, appliedDay: 12);
        Undo(application);

        Assert.Equal(ApplicationStatus.Saved, application.Status);
        Assert.Null(application.AppliedOn);
    }

    [Fact]
    public void First_status_and_older_changes_cannot_be_undone()
    {
        var application = Applied(1);
        Assert.Equal("The first status cannot be undone.", Error(() => Undo(application)));

        var first = application.Timeline[0].Id;
        Move(application, ApplicationStatus.Interview);
        Assert.Equal("Only the latest status change can be undone.", Error(() => application.UndoLastChange(first)));
    }

    // ---- Editing the apply date ----------------------------------------------------

    [Fact]
    public void Editing_the_apply_date_moves_the_applied_row_between_its_neighbours()
    {
        var application = Applied(5);
        Move(application, ApplicationStatus.Interview, day: 10);

        application.Update(Details, Dec(8), Today);
        Assert.Equal((Dec(8), Dec(8)), (application.AppliedOn!.Value, application.Timeline[0].OccurredOn));

        Assert.StartsWith("The apply date cannot be after 10 Dec 2026", Error(() => application.Update(Details, Dec(11), Today)));
        Assert.Equal("The apply date cannot be removed.", Error(() => application.Update(Details, null, Today)));
        Assert.Equal("Apply date cannot be in the future.", Error(() => application.Update(Details, Dec(24), Today)));
    }

    [Fact]
    public void Apply_date_cannot_move_before_an_earlier_withdrawal()
    {
        var application = Saved();
        Move(application, Withdrawn, day: 15);
        Move(application, ApplicationStatus.Applied, day: 18);

        Assert.StartsWith("The apply date cannot be before 15 Dec 2026", Error(() => application.Update(Details, Dec(14), Today)));
        application.Update(Details, Dec(16), Today);
        Assert.Equal(Dec(16), application.Timeline[^1].OccurredOn);
    }

    [Fact]
    public void Without_an_applied_row_the_apply_date_only_has_to_come_before_the_first_answer()
    {
        var application = Saved();
        Move(application, ApplicationStatus.Interview, day: 20, appliedDay: 12);

        application.Update(Details, Dec(1), Today);
        Assert.Equal(Dec(1), application.AppliedOn);
        Assert.Equal(Dec(20), application.Timeline[^1].OccurredOn);
        Assert.Equal("The apply date cannot be after the status date.", Error(() => application.Update(Details, Dec(21), Today)));
    }

    [Fact]
    public void Apply_date_of_a_saved_application_is_set_by_its_status_only() =>
        Assert.Equal("Change the status to record when you applied.", Error(() => Saved().Update(Details, Dec(1), Today)));

    // ---- Fields ----------------------------------------------------------------------

    [Fact]
    public void Text_is_trimmed_and_empty_text_becomes_null()
    {
        var application = Saved();
        application.Update(Details with { Company = "  Acme  ", Location = "   ", JobUrl = " https://example.com/job " }, null, Today);

        Assert.Equal("Acme", application.Company);
        Assert.Null(application.Location);
        Assert.Equal("https://example.com/job", application.JobUrl);
    }

    public static TheoryData<string, ApplicationDetails> InvalidDetails => new()
    {
        { "Company is required.", Details with { Company = " " } },
        { "Role is required.", Details with { Role = null } },
        { "Company must be at most 100 characters.", Details with { Company = new string('x', 101) } },
        { "Job link must start with http:// or https://.", Details with { JobUrl = "javascript:alert(1)" } },
        { "Job link must start with http:// or https://.", Details with { JobUrl = "example.com" } },
        { "Recruiter LinkedIn must start with http:// or https://.", Details with { RecruiterLinkedIn = "ftp://example.com" } },
        { "Recruiter email is not a valid email address.", Details with { RecruiterEmail = "not an email" } },
        { "Minimum salary cannot be negative.", Details with { SalaryMin = -1 } },
        { "Minimum salary cannot be more than maximum salary.", Details with { SalaryMin = 50_000, SalaryMax = 40_000 } },
        { "Maximum salary is too large.", Details with { SalaryMax = 10_000_000_000m } },
        { "Currency must be one of BDT, USD, EUR, GBP.", Details with { Currency = "INR" } }
    };

    [Theory]
    [MemberData(nameof(InvalidDetails), DisableDiscoveryEnumeration = true)]
    public void Invalid_fields_are_refused(string message, ApplicationDetails details) =>
        Assert.Equal(message, Error(() => Saved().Update(details, null, Today)));

    [Theory]
    [InlineData("BDT")]
    [InlineData("USD")]
    [InlineData("EUR")]
    [InlineData("GBP")]
    public void Allowed_currencies_and_equal_salary_ends_are_accepted(string currency)
    {
        var application = Saved();
        application.Update(Details with { Currency = currency, SalaryMin = 40_000, SalaryMax = 40_000 }, null, Today);
        Assert.Equal(currency, application.Currency);
    }
}
