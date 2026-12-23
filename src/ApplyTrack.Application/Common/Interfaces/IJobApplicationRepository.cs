using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Common.Interfaces;

/// <summary>
/// Persistence for applications. Every read takes the user's id and only returns that user's rows,
/// so no caller can forget the check.
/// </summary>
public interface IJobApplicationRepository
{
    /// <summary>Finds one application with everything under it, or null when it does not exist or is someone else's.</summary>
    Task<JobApplication?> FindAsync(Guid userId, Guid applicationId, CancellationToken cancellationToken = default);

    /// <summary>Finds the application that has this interview, or null when it does not exist or is someone else's.</summary>
    Task<JobApplication?> FindByInterviewAsync(Guid userId, Guid interviewId, CancellationToken cancellationToken = default);

    /// <summary>Finds the application that has this follow-up, or null when it does not exist or is someone else's.</summary>
    Task<JobApplication?> FindByFollowUpAsync(Guid userId, Guid followUpId, CancellationToken cancellationToken = default);

    /// <summary>All of the user's applications that match the search and filters, sorted, without pages.</summary>
    Task<IReadOnlyList<JobApplication>> ListMatchingAsync(Guid userId, ApplicationListQuery query, CancellationToken cancellationToken = default);

    /// <summary>One page of the applications that match the filters, without timelines, the total count, and the count per kind of work.</summary>
    Task<(IReadOnlyList<JobApplication> Items, int Total, IReadOnlyList<RoleAreaCount> RoleAreas)> ListAsync(
        Guid userId,
        ApplicationListQuery query,
        CancellationToken cancellationToken = default);

    /// <summary>All applications of the user with everything under them, for reading only.</summary>
    Task<IReadOnlyList<JobApplication>> ListAllAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>Marks a new application to be inserted on the next save.</summary>
    void Add(JobApplication application);

    /// <summary>Marks an application (and everything under it) to be deleted on the next save.</summary>
    void Remove(JobApplication application);

    /// <summary>Saves all pending changes.</summary>
    Task SaveChangesAsync(CancellationToken cancellationToken = default);
}
