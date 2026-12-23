using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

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

    /// <summary>What the user said to it.</summary>
    public required OfferAnswer Answer { get; init; }

    /// <summary>The day the user answered.</summary>
    public required DateOnly? AnsweredOn { get; init; }

    /// <summary>Current status of that application. The offer stays when the status moves on.</summary>
    public required ApplicationStatus Status { get; init; }

    /// <summary>Kind of employment.</summary>
    public required JobType? JobType { get; init; }

    /// <summary>Remote, hybrid or onsite.</summary>
    public required WorkModel? WorkModel { get; init; }

    /// <summary>Lowest monthly salary in the job post.</summary>
    public required decimal? PostedSalaryMin { get; init; }

    /// <summary>Highest monthly salary in the job post.</summary>
    public required decimal? PostedSalaryMax { get; init; }

    /// <summary>Currency of the salary in the job post.</summary>
    public required string PostedCurrency { get; init; }

    /// <summary>The apply date of that application.</summary>
    public required DateOnly? AppliedOn { get; init; }

    /// <summary>The status changes of that application, oldest first.</summary>
    public required IReadOnlyList<OfferStep> Steps { get; init; }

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
        Cons = offer.Cons,
        Answer = offer.Answer,
        AnsweredOn = offer.AnsweredOn,
        Status = application.Status,
        JobType = application.JobType,
        WorkModel = application.WorkModel,
        PostedSalaryMin = application.SalaryMin,
        PostedSalaryMax = application.SalaryMax,
        PostedCurrency = application.Currency,
        AppliedOn = application.AppliedOn,
        Steps = application.Timeline.Select(c => new OfferStep(c.ToStatus, c.OccurredOn)).ToList()
    };
}

/// <summary>A status the application reached on the way to the offer.</summary>
/// <param name="Status">The status.</param>
/// <param name="On">The day it was reached.</param>
public sealed record OfferStep(ApplicationStatus Status, DateOnly On);

/// <summary>The answer to an offer.</summary>
/// <param name="Answer">Accepted, Declined, or Pending to take the answer back.</param>
public sealed record AnswerOfferRequest(OfferAnswer Answer);
