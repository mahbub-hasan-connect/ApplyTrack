using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Application.Features.Board;

/// <summary>One card on the board.</summary>
/// <param name="Id">Application id.</param>
/// <param name="Company">Company name.</param>
/// <param name="Role">Job title.</param>
/// <param name="Status">The column the card is in.</param>
/// <param name="Source">Where the job was found.</param>
/// <param name="WorkModel">Remote, hybrid or onsite.</param>
/// <param name="AppliedOn">Apply date.</param>
/// <param name="DeadlineOn">Last day to apply.</param>
/// <param name="NextInterviewAtUtc">Start of the next planned interview (UTC).</param>
/// <param name="NextInterviewMode">Whether that interview is online, by phone or onsite.</param>
/// <param name="JobType">Kind of employment.</param>
/// <param name="RoleArea">Kind of work.</param>
/// <param name="SalaryMin">Lowest monthly salary.</param>
/// <param name="SalaryMax">Highest monthly salary.</param>
/// <param name="Currency">Currency of the salary.</param>
/// <param name="JobUrl">Link to the job post.</param>
/// <param name="Note">The first line of the notes.</param>
/// <param name="StatusSince">The day it got its current status.</param>
/// <param name="Offer">The offer, once there is one.</param>
public sealed record BoardCard(
    Guid Id,
    string Company,
    string Role,
    ApplicationStatus Status,
    JobSource Source,
    WorkModel? WorkModel,
    DateOnly? AppliedOn,
    DateOnly? DeadlineOn,
    DateTime? NextInterviewAtUtc,
    InterviewMode? NextInterviewMode,
    JobType? JobType,
    RoleArea RoleArea,
    decimal? SalaryMin,
    decimal? SalaryMax,
    string Currency,
    string? JobUrl,
    string? Note,
    DateOnly StatusSince,
    BoardOffer? Offer);

/// <summary>What a card shows of an offer.</summary>
/// <param name="MonthlySalary">Salary per month.</param>
/// <param name="Currency">Its currency.</param>
/// <param name="DecideBy">Last day to answer.</param>
/// <param name="Answer">What the user said to it.</param>
public sealed record BoardOffer(decimal MonthlySalary, string Currency, DateOnly? DecideBy, OfferAnswer Answer);

/// <summary>One column of the board.</summary>
/// <param name="Status">The status this column stands for.</param>
/// <param name="Count">How many cards it has.</param>
/// <param name="Cards">The cards, latest change first.</param>
public sealed record BoardColumn(ApplicationStatus Status, int Count, IReadOnlyList<BoardCard> Cards);
