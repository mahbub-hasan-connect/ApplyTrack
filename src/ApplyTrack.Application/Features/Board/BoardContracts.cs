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
public sealed record BoardCard(
    Guid Id,
    string Company,
    string Role,
    ApplicationStatus Status,
    JobSource Source,
    WorkModel? WorkModel,
    DateOnly? AppliedOn,
    DateOnly? DeadlineOn,
    DateTime? NextInterviewAtUtc);

/// <summary>One column of the board.</summary>
/// <param name="Status">The status this column stands for.</param>
/// <param name="Count">How many cards it has.</param>
/// <param name="Cards">The cards, latest change first.</param>
public sealed record BoardColumn(ApplicationStatus Status, int Count, IReadOnlyList<BoardCard> Cards);
