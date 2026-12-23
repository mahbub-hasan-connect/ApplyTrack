using ApplyTrack.Application.Common;
using ApplyTrack.Application.Common.Exceptions;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Application.Features.Interviews;

/// <summary>Interviews of the user's applications.</summary>
/// <param name="applications">Stored applications; interviews are reached through them.</param>
/// <param name="timeProvider">Source of the current time.</param>
public sealed class InterviewService(IJobApplicationRepository applications, TimeProvider timeProvider)
{
    private DateTime NowUtc => timeProvider.GetUtcNow().UtcDateTime;

    /// <summary>Upcoming interviews, the next one first; or past ones, the latest first.</summary>
    public async Task<IReadOnlyList<InterviewResponse>> ListAsync(
        Guid userId,
        InterviewPeriod when,
        CancellationToken cancellationToken = default)
    {
        var now = NowUtc;
        var rows = (await applications.ListAllAsync(userId, cancellationToken))
            .SelectMany(a => a.Interviews, (application, interview) => (Application: application, Interview: interview))
            .Where(x => x.Interview.IsUpcoming(now) == (when == InterviewPeriod.Upcoming));

        rows = when == InterviewPeriod.Upcoming
            ? rows.OrderBy(x => x.Interview.StartsAtUtc)
            : rows.OrderByDescending(x => x.Interview.StartsAtUtc);
        return rows.Select(x => InterviewResponse.From(x.Application, x.Interview)).ToList();
    }

    /// <summary>Adds an interview and, when asked, moves the application to Interview.</summary>
    public async Task<InterviewResponse> AddAsync(
        Guid userId,
        Guid applicationId,
        AddInterviewRequest request,
        CancellationToken cancellationToken = default)
    {
        var application = await applications.FindAsync(userId, applicationId, cancellationToken)
            ?? throw new NotFoundException("Application not found.");

        var interview = application.AddInterview(request.ToDetails());
        if (request.MoveToInterview && application.Status != ApplicationStatus.Interview)
        {
            application.ChangeStatus(ApplicationStatus.Interview, null, null, null, LocalTime.Today(timeProvider));
        }

        await applications.SaveChangesAsync(cancellationToken);
        return InterviewResponse.From(application, interview);
    }

    /// <summary>Changes the fields of an interview.</summary>
    public async Task<InterviewResponse> UpdateAsync(
        Guid userId,
        Guid interviewId,
        SaveInterviewRequest request,
        CancellationToken cancellationToken = default)
    {
        var (application, interview) = await RequireAsync(userId, interviewId, cancellationToken);
        interview.Update(request.ToDetails());
        await applications.SaveChangesAsync(cancellationToken);
        return InterviewResponse.From(application, interview);
    }

    /// <summary>Marks an interview as completed, cancelled or scheduled again.</summary>
    public async Task<InterviewResponse> SetStatusAsync(
        Guid userId,
        Guid interviewId,
        SetInterviewStatusRequest request,
        CancellationToken cancellationToken = default)
    {
        var (application, interview) = await RequireAsync(userId, interviewId, cancellationToken);
        interview.SetStatus(request.Status, request.ResultNotes, NowUtc);
        await applications.SaveChangesAsync(cancellationToken);
        return InterviewResponse.From(application, interview);
    }

    /// <summary>Deletes an interview.</summary>
    public async Task DeleteAsync(Guid userId, Guid interviewId, CancellationToken cancellationToken = default)
    {
        var (application, interview) = await RequireAsync(userId, interviewId, cancellationToken);
        application.RemoveInterview(interview);
        await applications.SaveChangesAsync(cancellationToken);
    }

    /// <summary>The interview as a calendar file.</summary>
    public async Task<string> GetCalendarAsync(Guid userId, Guid interviewId, CancellationToken cancellationToken = default)
    {
        var (application, interview) = await RequireAsync(userId, interviewId, cancellationToken);
        return InterviewCalendar.Write(application, interview, NowUtc);
    }

    private async Task<(JobApplication Application, Interview Interview)> RequireAsync(
        Guid userId,
        Guid interviewId,
        CancellationToken cancellationToken)
    {
        var application = await applications.FindByInterviewAsync(userId, interviewId, cancellationToken)
            ?? throw new NotFoundException("Interview not found.");
        return (application, application.Interviews.Single(i => i.Id == interviewId));
    }
}
