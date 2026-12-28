using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Tests.Domain;

/// <summary>A mistyped year is refused everywhere a date is entered, because later calculations would break on it.</summary>
public sealed class ImpossibleDateTests
{
    private static readonly DateOnly Today = new(2026, 12, 23);

    public static TheoryData<int> WrongYears => [1, 26, 1999, 2101, 9999];

    [Theory]
    [MemberData(nameof(WrongYears))]
    public void A_wrong_year_is_refused(int year)
    {
        var day = new DateOnly(year, 12, 31);
        var application = New(ApplicationStatus.Offer, Today);

        Refused(() => New(ApplicationStatus.Saved, null, day));
        Refused(() => New(ApplicationStatus.Applied, day));
        Refused(() => application.Update(new ApplicationDetails { Company = "Acme", Role = "Developer" }, day, Today));
        Refused(() => application.ChangeStatus(ApplicationStatus.Rejected, day, null, null, Today));
        Refused(() => application.AddFollowUp("Call", day));
        Refused(() => application.AddInterview(new InterviewDetails { StartsAtUtc = day.ToDateTime(new(23, 30), DateTimeKind.Utc), DurationMinutes = 60 }));
        Refused(() => application.SetOffer(new OfferDetails { MonthlySalary = 1, DecideBy = day }));
        Refused(() => application.SetOffer(new OfferDetails { MonthlySalary = 1, StartsOn = day }));
    }

    [Theory]
    [InlineData(2000)]
    [InlineData(2100)]
    public void The_first_and_the_last_year_are_fine(int year) =>
        Assert.Equal(year, New(ApplicationStatus.Saved, null, new DateOnly(year, 1, 1)).DeadlineOn!.Value.Year);

    private static JobApplication New(ApplicationStatus status, DateOnly? appliedOn, DateOnly? deadlineOn = null) =>
        JobApplication.Create(Guid.NewGuid(), new ApplicationDetails { Company = "Acme", Role = "Developer", DeadlineOn = deadlineOn }, status, appliedOn, null, Today);

    private static void Refused(Action action) => Assert.Throws<DomainException>(action);
}
