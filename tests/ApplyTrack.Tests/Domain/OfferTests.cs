using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Tests.Domain;

/// <summary>When an offer can be added and how its total is calculated.</summary>
public sealed class OfferTests
{
    private static readonly DateOnly Today = new(2026, 12, 23);
    private static readonly OfferDetails Details = new() { MonthlySalary = 65_000, YearlyBonus = 130_000 };

    private static JobApplication Saved() => JobApplication.Create(
        Guid.NewGuid(), new ApplicationDetails { Company = "Acme", Role = "Developer" }, ApplicationStatus.Saved, null, null, Today);

    private static JobApplication Offered()
    {
        var application = Saved();
        application.ChangeStatus(ApplicationStatus.Offer, null, null, null, Today);
        return application;
    }

    private static string Error(Action action) => Assert.Throws<DomainException>(action).Message;

    [Fact]
    public void Can_be_added_only_in_status_offer() =>
        Assert.Equal("Move the application to Offer first.", Error(() => Saved().SetOffer(Details)));

    [Fact]
    public void Yearly_total_is_twelve_salaries_plus_the_bonus()
    {
        var application = Offered();
        application.SetOffer(Details);
        Assert.Equal(910_000, application.Offer!.YearlyTotal);
    }

    [Fact]
    public void Stays_and_can_be_changed_after_the_status_changed()
    {
        var application = Offered();
        application.SetOffer(Details);
        application.ChangeStatus(ApplicationStatus.Withdrawn, null, null, null, Today);

        application.SetOffer(Details with { MonthlySalary = 70_000 });
        Assert.Equal(70_000, application.Offer!.MonthlySalary);
    }

    [Fact]
    public void Can_be_accepted_declined_and_taken_back()
    {
        var application = Offered();
        Assert.Equal("Add the offer first.", Error(() => application.AnswerOffer(OfferAnswer.Accepted, Today)));

        application.SetOffer(Details);
        Assert.Equal((OfferAnswer.Pending, null), (application.Offer!.Answer, application.Offer.AnsweredOn));

        application.AnswerOffer(OfferAnswer.Accepted, Today);
        application.SetOffer(Details with { MonthlySalary = 70_000 });
        Assert.Equal((OfferAnswer.Accepted, Today), (application.Offer.Answer, application.Offer.AnsweredOn));

        application.AnswerOffer(OfferAnswer.Pending, Today);
        Assert.Equal((OfferAnswer.Pending, null), (application.Offer.Answer, application.Offer.AnsweredOn));

        application.ChangeStatus(ApplicationStatus.Withdrawn, null, null, null, Today);
        Assert.StartsWith("Only an offer", Error(() => application.AnswerOffer(OfferAnswer.Declined, Today)), StringComparison.Ordinal);
    }

    [Fact]
    public void Refuses_no_salary_negative_amounts_and_unknown_currencies()
    {
        Assert.Equal("Monthly salary is required.", Error(() => Offered().SetOffer(Details with { MonthlySalary = 0 })));
        Assert.Equal("Yearly bonus cannot be negative.", Error(() => Offered().SetOffer(Details with { YearlyBonus = -1 })));
        Assert.StartsWith("Currency must be", Error(() => Offered().SetOffer(Details with { Currency = "INR" })), StringComparison.Ordinal);
    }

    [Fact]
    public void Undo_of_the_first_application_step_is_refused_while_there_is_an_offer()
    {
        var application = Offered();
        application.SetOffer(Details);
        Assert.Equal("Delete its interviews and offer first.", Error(() => application.UndoLastChange(application.Timeline[^1].Id)));

        application.RemoveOffer();
        application.UndoLastChange(application.Timeline[^1].Id);
        Assert.Equal(ApplicationStatus.Saved, application.Status);
    }
}
