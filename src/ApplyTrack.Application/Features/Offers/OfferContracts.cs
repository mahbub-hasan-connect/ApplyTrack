using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.Offers;

/// <summary>One offer, with its yearly total.</summary>
public sealed record OfferResponse : OfferDetails
{
    /// <summary>The application the offer belongs to.</summary>
    public required Guid ApplicationId { get; init; }

    /// <summary>Company of that application.</summary>
    public required string Company { get; init; }

    /// <summary>Role of that application.</summary>
    public required string Role { get; init; }

    /// <summary>Twelve salaries plus the yearly bonus.</summary>
    public required decimal YearlyTotal { get; init; }

    internal static OfferResponse From(JobApplication application, Offer offer) => new()
    {
        ApplicationId = application.Id,
        Company = application.Company,
        Role = application.Role,
        MonthlySalary = offer.MonthlySalary,
        Currency = offer.Currency,
        YearlyBonus = offer.YearlyBonus,
        YearlyTotal = offer.YearlyTotal,
        StartsOn = offer.StartsOn,
        DecideBy = offer.DecideBy,
        HasHealthInsurance = offer.HasHealthInsurance,
        HasProvidentFund = offer.HasProvidentFund,
        HasPaidLeave = offer.HasPaidLeave,
        HasTransport = offer.HasTransport,
        HasLunch = offer.HasLunch,
        HasTrainingBudget = offer.HasTrainingBudget,
        HasFlexibleHours = offer.HasFlexibleHours,
        Pros = offer.Pros,
        Cons = offer.Cons
    };
}
