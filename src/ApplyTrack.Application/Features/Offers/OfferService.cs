using ApplyTrack.Application.Common;
using ApplyTrack.Application.Common.Exceptions;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Application.Features.Offers;

/// <summary>Offers of the user's applications.</summary>
/// <param name="applications">Stored applications; an offer is reached through its application.</param>
/// <param name="timeProvider">Source of the current time.</param>
public sealed class OfferService(IJobApplicationRepository applications, TimeProvider timeProvider)
{
    /// <summary>All offers: those that wait for an answer first, the one to decide soonest on top.</summary>
    public async Task<IReadOnlyList<OfferResponse>> ListAsync(Guid userId, CancellationToken cancellationToken = default) =>
        (await applications.ListAllAsync(userId, cancellationToken))
            .Where(a => a.Offer is not null)
            .OrderBy(a => a.Offer!.Answer != OfferAnswer.Pending)
            .ThenBy(a => a.Offer!.DecideBy ?? DateOnly.MaxValue)
            .ThenBy(a => a.Company, StringComparer.OrdinalIgnoreCase)
            .Select(a => OfferResponse.From(a, a.Offer!))
            .ToList();

    /// <summary>Adds the offer of an application, or replaces it.</summary>
    public async Task<OfferResponse> SaveAsync(
        Guid userId,
        Guid applicationId,
        OfferDetails details,
        CancellationToken cancellationToken = default)
    {
        var application = await RequireAsync(userId, applicationId, cancellationToken);
        application.SetOffer(details);
        await applications.SaveChangesAsync(cancellationToken);
        return OfferResponse.From(application, application.Offer!);
    }

    /// <summary>Records that the user accepted or declined the offer, or takes that back.</summary>
    public async Task<OfferResponse> AnswerAsync(
        Guid userId,
        Guid applicationId,
        OfferAnswer answer,
        CancellationToken cancellationToken = default)
    {
        var application = await RequireAsync(userId, applicationId, cancellationToken);
        application.AnswerOffer(answer, LocalTime.Today(timeProvider));
        await applications.SaveChangesAsync(cancellationToken);
        return OfferResponse.From(application, application.Offer!);
    }

    /// <summary>Deletes the offer of an application.</summary>
    public async Task DeleteAsync(Guid userId, Guid applicationId, CancellationToken cancellationToken = default)
    {
        var application = await RequireAsync(userId, applicationId, cancellationToken);
        if (application.Offer is null)
        {
            throw new NotFoundException("Offer not found.");
        }

        application.RemoveOffer();
        await applications.SaveChangesAsync(cancellationToken);
    }

    private async Task<JobApplication> RequireAsync(Guid userId, Guid applicationId, CancellationToken cancellationToken) =>
        await applications.FindAsync(userId, applicationId, cancellationToken)
        ?? throw new NotFoundException("Application not found.");
}
