using ApplyTrack.Application.Common.Exceptions;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.FollowUps;

/// <summary>Follow-ups of the user's applications.</summary>
/// <param name="applications">Stored applications; follow-ups are reached through them.</param>
/// <param name="timeProvider">Source of the current time.</param>
public sealed class FollowUpService(IJobApplicationRepository applications, TimeProvider timeProvider)
{
    /// <summary>Adds a follow-up to an application.</summary>
    public async Task<FollowUpResponse> AddAsync(
        Guid userId,
        Guid applicationId,
        SaveFollowUpRequest request,
        CancellationToken cancellationToken = default)
    {
        var application = await applications.FindAsync(userId, applicationId, cancellationToken)
            ?? throw new NotFoundException("Application not found.");
        var followUp = application.AddFollowUp(request.Title, request.DueOn);
        await applications.SaveChangesAsync(cancellationToken);
        return FollowUpResponse.From(followUp);
    }

    /// <summary>Changes the title and the day.</summary>
    public Task<FollowUpResponse> UpdateAsync(
        Guid userId,
        Guid followUpId,
        SaveFollowUpRequest request,
        CancellationToken cancellationToken = default) =>
        ChangeAsync(userId, followUpId, f => f.Update(request.Title, request.DueOn), cancellationToken);

    /// <summary>Ticks a follow-up off.</summary>
    public Task<FollowUpResponse> CompleteAsync(Guid userId, Guid followUpId, CancellationToken cancellationToken = default) =>
        ChangeAsync(userId, followUpId, f => f.Complete(timeProvider.GetUtcNow().UtcDateTime), cancellationToken);

    /// <summary>Opens a finished follow-up again.</summary>
    public Task<FollowUpResponse> ReopenAsync(Guid userId, Guid followUpId, CancellationToken cancellationToken = default) =>
        ChangeAsync(userId, followUpId, f => f.Reopen(), cancellationToken);

    /// <summary>Deletes a follow-up.</summary>
    public async Task DeleteAsync(Guid userId, Guid followUpId, CancellationToken cancellationToken = default)
    {
        var (application, followUp) = await RequireAsync(userId, followUpId, cancellationToken);
        application.RemoveFollowUp(followUp);
        await applications.SaveChangesAsync(cancellationToken);
    }

    private async Task<FollowUpResponse> ChangeAsync(
        Guid userId,
        Guid followUpId,
        Action<FollowUp> change,
        CancellationToken cancellationToken)
    {
        var (_, followUp) = await RequireAsync(userId, followUpId, cancellationToken);
        change(followUp);
        await applications.SaveChangesAsync(cancellationToken);
        return FollowUpResponse.From(followUp);
    }

    private async Task<(JobApplication Application, FollowUp FollowUp)> RequireAsync(
        Guid userId,
        Guid followUpId,
        CancellationToken cancellationToken)
    {
        var application = await applications.FindByFollowUpAsync(userId, followUpId, cancellationToken)
            ?? throw new NotFoundException("Follow-up not found.");
        return (application, application.FollowUps.Single(f => f.Id == followUpId));
    }
}
