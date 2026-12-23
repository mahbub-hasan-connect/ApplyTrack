using ApplyTrack.Domain.Common;

namespace ApplyTrack.Domain.Entities;

/// <summary>The fields of an offer, as typed in the form.</summary>
public record OfferDetails
{
    /// <summary>Salary per month.</summary>
    public decimal MonthlySalary { get; init; }

    /// <summary>BDT, USD, EUR or GBP.</summary>
    public string? Currency { get; init; } = Currencies.Default;

    /// <summary>Festival bonus and any other fixed yearly money.</summary>
    public decimal YearlyBonus { get; init; }

    /// <summary>First working day.</summary>
    public DateOnly? StartsOn { get; init; }

    /// <summary>Last day to answer.</summary>
    public DateOnly? DecideBy { get; init; }

    /// <summary>Health insurance is included.</summary>
    public bool HasHealthInsurance { get; init; }

    /// <summary>Provident fund is included.</summary>
    public bool HasProvidentFund { get; init; }

    /// <summary>Paid leave is included.</summary>
    public bool HasPaidLeave { get; init; }

    /// <summary>Transport is included.</summary>
    public bool HasTransport { get; init; }

    /// <summary>Lunch is included.</summary>
    public bool HasLunch { get; init; }

    /// <summary>Training budget is included.</summary>
    public bool HasTrainingBudget { get; init; }

    /// <summary>Flexible hours is included.</summary>
    public bool HasFlexibleHours { get; init; }

    /// <summary>What is good about it.</summary>
    public string? Pros { get; init; }

    /// <summary>What is not so good.</summary>
    public string? Cons { get; init; }
}
