using ApplyTrack.Application.Common;
using ApplyTrack.Application.Common.Exceptions;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.Applications;

/// <summary>Adding, editing, deleting and listing applications, and moving them between statuses.</summary>
/// <param name="applications">Stored applications.</param>
/// <param name="cvVersions">Stored CV versions, to check ownership and show names.</param>
/// <param name="documents">The CVs of the applications and of the versions.</param>
/// <param name="timeProvider">Source of the current time.</param>
public sealed class ApplicationService(
    IJobApplicationRepository applications,
    ICvVersionRepository cvVersions,
    ICvDocumentRepository documents,
    TimeProvider timeProvider)
{
    private DateOnly Today => LocalTime.Today(timeProvider);

    /// <summary>One page of the user's applications that match the filters.</summary>
    public async Task<ApplicationListResponse> ListAsync(
        Guid userId,
        ApplicationListQuery query,
        CancellationToken cancellationToken = default)
    {
        var (items, total, roleAreas) = await applications.ListAsync(userId, query, cancellationToken);
        var cvNames = (await cvVersions.ListAsync(userId, cancellationToken)).ToDictionary(c => c.Id, c => c.Name);
        var withCv = await documents.ListApplicationsWithCvAsync(userId, cancellationToken);

        var rows = items
            .Select(a => new ApplicationListItem(
                a.Id, a.Company, a.Role, a.Status, a.Source, a.JobType, a.WorkModel, a.RoleArea, a.Location, a.AppliedOn, a.DeadlineOn,
                a.CvVersionId is { } cvId ? cvNames.GetValueOrDefault(cvId) : null,
                withCv.Contains(a.Id),
                a.SalaryMin, a.SalaryMax, a.Currency, a.JobUrl, a.CreatedAtUtc, a.UpdatedAtUtc))
            .ToList();

        return new ApplicationListResponse(rows, total, query.Page, query.PageSize, roleAreas);
    }

    /// <summary>One application with its timeline.</summary>
    public async Task<ApplicationResponse> GetAsync(Guid userId, Guid applicationId, CancellationToken cancellationToken = default) =>
        await RespondAsync(await RequireAsync(userId, applicationId, cancellationToken), cancellationToken);

    /// <summary>Adds an application.</summary>
    public async Task<ApplicationResponse> CreateAsync(
        Guid userId,
        CreateApplicationRequest request,
        CancellationToken cancellationToken = default)
    {
        await EnsureOwnCvVersionAsync(userId, request.CvVersionId, cancellationToken);

        var application = JobApplication.Create(
            userId, request.ToDetails(), request.Status, request.AppliedOn, request.StatusOn, Today);
        if (request.FollowUpOn is { } followUpOn)
        {
            application.RemindToFollowUp(followUpOn);
        }

        applications.Add(application);
        await CopyChosenCvAsync(application, cancellationToken);
        await applications.SaveChangesAsync(cancellationToken);
        return await RespondAsync(application, cancellationToken);
    }

    /// <summary>Changes the fields of an application, but not its status.</summary>
    public async Task<ApplicationResponse> UpdateAsync(
        Guid userId,
        Guid applicationId,
        UpdateApplicationRequest request,
        CancellationToken cancellationToken = default)
    {
        var application = await RequireAsync(userId, applicationId, cancellationToken);
        if (request.UpdatedAtUtc is { } opened && opened.ToUniversalTime() != application.UpdatedAtUtc)
        {
            throw new ConflictException("This job was changed in another tab or on another device after you opened it. Your changes are not saved yet.");
        }

        await EnsureOwnCvVersionAsync(userId, request.CvVersionId, cancellationToken);

        var isNewChoice = request.CvVersionId != application.CvVersionId;
        application.Update(request.ToDetails(), request.AppliedOn, Today);
        if (isNewChoice)
        {
            await CopyChosenCvAsync(application, cancellationToken);
        }

        await applications.SaveChangesAsync(cancellationToken);
        return await RespondAsync(application, cancellationToken);
    }

    /// <summary>Deletes an application and everything under it.</summary>
    public async Task DeleteAsync(Guid userId, Guid applicationId, CancellationToken cancellationToken = default)
    {
        applications.Remove(await RequireAsync(userId, applicationId, cancellationToken));
        await applications.SaveChangesAsync(cancellationToken);
        await documents.DeleteUnusedFilesAsync(userId, cancellationToken);
    }

    /// <summary>Moves an application to another status.</summary>
    public async Task<ApplicationResponse> ChangeStatusAsync(
        Guid userId,
        Guid applicationId,
        ChangeStatusRequest request,
        CancellationToken cancellationToken = default)
    {
        var application = await RequireAsync(userId, applicationId, cancellationToken);
        application.ChangeStatus(request.Status, request.OccurredOn, request.AppliedOn, request.Note, Today);
        if (request.FollowUpOn is { } followUpOn)
        {
            application.RemindToFollowUp(followUpOn);
        }

        await applications.SaveChangesAsync(cancellationToken);
        return await RespondAsync(application, cancellationToken);
    }

    /// <summary>Takes back the latest status change.</summary>
    public async Task<ApplicationResponse> UndoStatusAsync(
        Guid userId,
        Guid applicationId,
        Guid changeId,
        CancellationToken cancellationToken = default)
    {
        var application = await RequireAsync(userId, applicationId, cancellationToken);
        if (application.Timeline.All(c => c.Id != changeId))
        {
            throw new NotFoundException("Status change not found.");
        }

        application.UndoLastChange(changeId);
        await applications.SaveChangesAsync(cancellationToken);
        return await RespondAsync(application, cancellationToken);
    }

    private async Task<JobApplication> RequireAsync(Guid userId, Guid applicationId, CancellationToken cancellationToken) =>
        await applications.FindAsync(userId, applicationId, cancellationToken)
        ?? throw new NotFoundException("Application not found.");

    private async Task EnsureOwnCvVersionAsync(Guid userId, Guid? cvVersionId, CancellationToken cancellationToken)
    {
        if (cvVersionId is { } id && await cvVersions.FindAsync(userId, id, cancellationToken) is null)
        {
            throw new DomainException("Choose one of your own CV versions.");
        }
    }

    /// <summary>
    /// Gives the application its own copy of the chosen CV version, so later changes to the version do not change what
    /// was sent. A CV that the job already has is never replaced here.
    /// </summary>
    private async Task CopyChosenCvAsync(JobApplication application, CancellationToken cancellationToken)
    {
        if (application.CvVersionId is { } versionId
            && await documents.FindForApplicationAsync(application.UserId, application.Id, cancellationToken) is null
            && await documents.FindForVersionAsync(application.UserId, versionId, cancellationToken) is { } original)
        {
            var version = await cvVersions.FindAsync(application.UserId, versionId, cancellationToken);
            documents.Add(original.Copy(version?.Name).For(application));
        }
    }

    private async Task<ApplicationResponse> RespondAsync(JobApplication application, CancellationToken cancellationToken)
    {
        var cvVersion = application.CvVersionId is { } id
            ? await cvVersions.FindAsync(application.UserId, id, cancellationToken)
            : null;
        var cv = await documents.SummaryForApplicationAsync(application, cancellationToken);
        return ApplicationResponse.From(application, cvVersion?.Name, cv);
    }
}
