using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Application.Features.Board;

/// <summary>Builds the board: every application of the user, in one column per status.</summary>
/// <param name="applications">Stored applications.</param>
/// <param name="timeProvider">Source of the current time.</param>
public sealed class BoardService(IJobApplicationRepository applications, TimeProvider timeProvider)
{
    /// <summary>All seven columns in status order, also the empty ones.</summary>
    public async Task<IReadOnlyList<BoardColumn>> GetAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var all = await applications.ListAllAsync(userId, cancellationToken);
        var now = timeProvider.GetUtcNow().UtcDateTime;
        var byStatus = all.ToLookup(a => a.Status);

        return Enum.GetValues<ApplicationStatus>()
            .Select(status =>
            {
                var cards = byStatus[status]
                    .OrderByDescending(a => a.UpdatedAtUtc)
                    .Select(a => CardOf(a, now))
                    .ToList();
                return new BoardColumn(status, cards.Count, cards);
            })
            .ToList();
    }

    private static BoardCard CardOf(JobApplication a, DateTime now)
    {
        // Interviews come latest first, so the last upcoming one is the next.
        var next = a.Interviews.LastOrDefault(i => i.IsUpcoming(now));
        return new BoardCard(
            a.Id, a.Company, a.Role, a.Status, a.Source, a.WorkModel, a.AppliedOn, a.DeadlineOn, next?.StartsAtUtc, next?.Mode,
            a.JobType, a.RoleArea, a.SalaryMin, a.SalaryMax, a.Currency, a.JobUrl, a.Notes?.Split('\n')[0].Trim(), a.Timeline[^1].OccurredOn,
            a.Offer is { } offer ? new BoardOffer(offer.MonthlySalary, offer.Currency, offer.DecideBy, offer.Answer) : null);
    }
}
