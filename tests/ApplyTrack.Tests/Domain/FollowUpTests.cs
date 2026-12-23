using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Tests.Domain;

/// <summary>Follow-ups and the reminder after applying.</summary>
public sealed class FollowUpTests
{
    private static readonly DateOnly Today = new(2026, 12, 23);
    private static readonly DateTime Now = new(2026, 12, 23, 9, 0, 0, DateTimeKind.Utc);

    private static JobApplication New(ApplicationStatus status) => JobApplication.Create(
        Guid.NewGuid(), new ApplicationDetails { Company = "Acme", Role = "Developer" }, status,
        status == ApplicationStatus.Saved ? null : Today, null, Today);

    [Fact]
    public void Reminder_is_named_after_the_company_and_needs_status_applied()
    {
        var application = New(ApplicationStatus.Applied);
        application.RemindToFollowUp(Today.AddDays(7));

        var followUp = Assert.Single(application.FollowUps);
        Assert.Equal(("Follow up with Acme", Today.AddDays(7)), (followUp.Title, followUp.DueOn));
        Assert.Throws<DomainException>(() => New(ApplicationStatus.Saved).RemindToFollowUp(Today));
    }

    [Fact]
    public void Can_be_ticked_off_and_opened_again()
    {
        var followUp = New(ApplicationStatus.Saved).AddFollowUp(" Call ", Today);

        followUp.Complete(Now);
        followUp.Complete(Now.AddHours(1));
        Assert.Equal(("Call", Now), (followUp.Title, followUp.DoneAtUtc));

        followUp.Reopen();
        Assert.Null(followUp.DoneAtUtc);
    }

    [Fact]
    public void Needs_a_title_and_a_day()
    {
        Assert.Equal("Title is required.", Assert.Throws<DomainException>(() => New(ApplicationStatus.Saved).AddFollowUp(" ", Today)).Message);
        Assert.Equal("Due date is required.", Assert.Throws<DomainException>(() => New(ApplicationStatus.Saved).AddFollowUp("Call", default)).Message);
    }
}
