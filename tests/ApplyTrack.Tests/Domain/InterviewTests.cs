using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Tests.Domain;

/// <summary>When interviews can be added, completed and undone.</summary>
public sealed class InterviewTests
{
    private static readonly DateOnly Today = new(2026, 12, 23);
    private static readonly DateTime Start = new(2026, 12, 23, 9, 30, 0, DateTimeKind.Utc);
    private static readonly InterviewDetails Details = new() { Round = InterviewRound.Technical, StartsAtUtc = Start, Mode = InterviewMode.Online };

    private static JobApplication New(ApplicationStatus status) => JobApplication.Create(
        Guid.NewGuid(), new ApplicationDetails { Company = "Acme", Role = "Developer" }, status,
        status == ApplicationStatus.Saved ? null : Today, null, Today);

    private static string Error(Action action) => Assert.Throws<DomainException>(action).Message;

    [Theory]
    [InlineData(ApplicationStatus.Applied)]
    [InlineData(ApplicationStatus.Assessment)]
    [InlineData(ApplicationStatus.Interview)]
    [InlineData(ApplicationStatus.Offer)]
    public void Can_be_added_while_the_application_is_active(ApplicationStatus status) =>
        Assert.Equal(InterviewStatus.Scheduled, New(status).AddInterview(Details).Status);

    [Fact]
    public void Cannot_be_added_to_a_saved_or_closed_application()
    {
        var withdrawn = New(ApplicationStatus.Applied);
        withdrawn.ChangeStatus(ApplicationStatus.Withdrawn, null, null, null, Today);

        foreach (var application in new[] { New(ApplicationStatus.Saved), New(ApplicationStatus.Rejected), withdrawn })
        {
            Assert.Equal("Move the application to an active status first.", Error(() => application.AddInterview(Details)));
        }
    }

    [Theory]
    [InlineData(14)]
    [InlineData(481)]
    public void Duration_has_limits(int minutes) =>
        Assert.Equal("Duration must be 15 to 480 minutes.", Error(() => New(ApplicationStatus.Applied).AddInterview(Details with { DurationMinutes = minutes })));

    [Fact]
    public void Meeting_link_must_be_a_web_address() =>
        Assert.Contains("http", Error(() => New(ApplicationStatus.Applied).AddInterview(Details with { MeetingUrl = "javascript:alert(1)" })), StringComparison.Ordinal);

    [Fact]
    public void Can_be_completed_only_after_it_started_and_can_be_reopened()
    {
        var interview = New(ApplicationStatus.Applied).AddInterview(Details);

        Assert.Equal("An interview cannot be completed before it starts.", Error(() => interview.SetStatus(InterviewStatus.Completed, null, Start.AddMinutes(-1))));
        interview.SetStatus(InterviewStatus.Completed, "Went well", Start);
        interview.SetStatus(InterviewStatus.Scheduled, null, Start);

        Assert.Equal((InterviewStatus.Scheduled, "Went well"), (interview.Status, interview.ResultNotes));
    }

    [Fact]
    public void Is_upcoming_until_it_ends_unless_cancelled()
    {
        var interview = New(ApplicationStatus.Applied).AddInterview(Details);

        Assert.True(interview.IsUpcoming(Start.AddMinutes(59)));
        Assert.False(interview.IsUpcoming(Start.AddMinutes(60)));
        interview.SetStatus(InterviewStatus.Cancelled, null, Start.AddDays(-1));
        Assert.False(interview.IsUpcoming(Start.AddDays(-1)));
    }

    [Fact]
    public void Undo_of_the_first_application_step_is_refused_while_there_are_interviews()
    {
        var application = New(ApplicationStatus.Saved);
        application.ChangeStatus(ApplicationStatus.Applied, null, null, null, Today);
        var interview = application.AddInterview(Details);
        application.ChangeStatus(ApplicationStatus.Interview, null, null, null, Today);

        // A later step can still be undone. Only the step that made it "applied" is protected.
        application.UndoLastChange(application.Timeline[^1].Id);
        Assert.Equal("Delete its interviews and offer first.", Error(() => application.UndoLastChange(application.Timeline[^1].Id)));

        application.RemoveInterview(interview);
        application.UndoLastChange(application.Timeline[^1].Id);
        Assert.Equal((ApplicationStatus.Saved, null), (application.Status, application.AppliedOn));
    }
}
