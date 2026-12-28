using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Domain.Entities;

/// <summary>The offer of an application. Add or change it with <see cref="JobApplication.SetOffer"/>.</summary>
public sealed class Offer : BaseEntity
{
    /// <summary>Maximum length of the pros and of the cons.</summary>
    public const int TextMaxLength = 1000;

    private const int MonthsPerYear = 12;

    // Required by EF Core to rebuild the object from the database.
    private Offer()
    {
    }

    internal Offer(OfferDetails details) => Update(details);

    /// <summary>The application this offer belongs to.</summary>
    public Guid JobApplicationId { get; private set; }

    /// <summary>Salary per month.</summary>
    public decimal MonthlySalary { get; private set; }

    /// <summary>Currency of the salary and the bonus.</summary>
    public string Currency { get; private set; } = Currencies.Default;

    /// <summary>Festival bonus and any other fixed yearly money.</summary>
    public decimal YearlyBonus { get; private set; }

    /// <summary>Twelve salaries plus the yearly bonus. Calculated, not stored.</summary>
    public decimal YearlyTotal => (MonthlySalary * MonthsPerYear) + YearlyBonus;

    /// <summary>First working day.</summary>
    public DateOnly? StartsOn { get; private set; }

    /// <summary>Last day to answer.</summary>
    public DateOnly? DecideBy { get; private set; }

    /// <summary>Health insurance is included.</summary>
    public bool HasHealthInsurance { get; private set; }

    /// <summary>Provident fund is included.</summary>
    public bool HasProvidentFund { get; private set; }

    /// <summary>Paid leave is included.</summary>
    public bool HasPaidLeave { get; private set; }

    /// <summary>Transport is included.</summary>
    public bool HasTransport { get; private set; }

    /// <summary>Lunch is included.</summary>
    public bool HasLunch { get; private set; }

    /// <summary>Training budget is included.</summary>
    public bool HasTrainingBudget { get; private set; }

    /// <summary>Flexible hours is included.</summary>
    public bool HasFlexibleHours { get; private set; }

    /// <summary>What is good about it.</summary>
    public string? Pros { get; private set; }

    /// <summary>What is not so good.</summary>
    public string? Cons { get; private set; }

    /// <summary>What the user said to it.</summary>
    public OfferAnswer Answer { get; private set; }

    /// <summary>The day the user answered; null while it is not answered.</summary>
    public DateOnly? AnsweredOn { get; private set; }

    internal void SetAnswer(OfferAnswer answer, DateOnly today)
    {
        Answer = Guard.Defined(answer, "Answer");
        AnsweredOn = answer == OfferAnswer.Pending ? null : today;
    }

    internal void Update(OfferDetails details)
    {
        ArgumentNullException.ThrowIfNull(details);

        MonthlySalary = Guard.Money(details.MonthlySalary, "Monthly salary");
        if (MonthlySalary == 0)
        {
            throw new DomainException("Monthly salary is required.");
        }

        Currency = Currencies.Check(details.Currency);
        YearlyBonus = Guard.Money(details.YearlyBonus, "Yearly bonus");
        StartsOn = details.StartsOn is { } start ? Guard.Day(start, "Start date") : null;
        DecideBy = details.DecideBy is { } last ? Guard.Day(last, "Last day to answer") : null;
        HasHealthInsurance = details.HasHealthInsurance;
        HasProvidentFund = details.HasProvidentFund;
        HasPaidLeave = details.HasPaidLeave;
        HasTransport = details.HasTransport;
        HasLunch = details.HasLunch;
        HasTrainingBudget = details.HasTrainingBudget;
        HasFlexibleHours = details.HasFlexibleHours;
        Pros = Guard.Optional(details.Pros, "Pros", TextMaxLength);
        Cons = Guard.Optional(details.Cons, "Cons", TextMaxLength);
    }
}
