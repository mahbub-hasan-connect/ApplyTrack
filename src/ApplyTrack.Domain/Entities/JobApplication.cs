using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Enums;
using ApplyTrack.Domain.Services;

namespace ApplyTrack.Domain.Entities;

/// <summary>
/// One job the user saved or applied to, together with its timeline.
/// The status only changes through methods here, so every change follows the rules and is recorded.
/// </summary>
/// <remarks>
/// "Today" is passed in by the caller. The entity has no clock, which keeps the date rules easy to test.
/// </remarks>
public sealed class JobApplication : BaseEntity
{
    /// <summary>Maximum length of company, role, location and recruiter name.</summary>
    public const int NameMaxLength = 100;

    /// <summary>Maximum length of a web address.</summary>
    public const int UrlMaxLength = 500;

    /// <summary>Maximum length of the notes.</summary>
    public const int NotesMaxLength = 4000;

    /// <summary>Maximum length of the recruiter's email.</summary>
    public const int EmailMaxLength = 256;

    /// <summary>Maximum length of the recruiter's phone.</summary>
    public const int PhoneMaxLength = 30;

    private readonly List<StatusChange> _timeline = [];
    private readonly List<Interview> _interviews = [];
    private readonly List<FollowUp> _followUps = [];

    // Required by EF Core to rebuild the object from the database.
    private JobApplication()
    {
    }

    /// <summary>The owner. Only this user can see the application.</summary>
    public Guid UserId { get; private set; }

    /// <summary>Company name.</summary>
    public string Company { get; private set; } = string.Empty;

    /// <summary>Job title.</summary>
    public string Role { get; private set; } = string.Empty;

    /// <summary>Link to the job post.</summary>
    public string? JobUrl { get; private set; }

    /// <summary>Where the job is.</summary>
    public string? Location { get; private set; }

    /// <summary>Full-time, part-time and so on.</summary>
    public JobType? JobType { get; private set; }

    /// <summary>Remote, hybrid or onsite.</summary>
    public WorkModel? WorkModel { get; private set; }

    /// <summary>Kind of work, for the role filter.</summary>
    public RoleArea RoleArea { get; private set; } = RoleArea.Other;

    /// <summary>Lowest monthly salary.</summary>
    public decimal? SalaryMin { get; private set; }

    /// <summary>Highest monthly salary.</summary>
    public decimal? SalaryMax { get; private set; }

    /// <summary>Currency of the salary.</summary>
    public string Currency { get; private set; } = Currencies.Default;

    /// <summary>Where the job was found.</summary>
    public JobSource Source { get; private set; }

    /// <summary>Current status. Always the status of the last timeline row.</summary>
    public ApplicationStatus Status { get; private set; }

    /// <summary>The day the application was sent; null when it was never sent.</summary>
    public DateOnly? AppliedOn { get; private set; }

    /// <summary>Last day to apply.</summary>
    public DateOnly? DeadlineOn { get; private set; }

    /// <summary>The CV version that was sent.</summary>
    public Guid? CvVersionId { get; private set; }

    /// <summary>Free notes.</summary>
    public string? Notes { get; private set; }

    /// <summary>Recruiter's name.</summary>
    public string? RecruiterName { get; private set; }

    /// <summary>Recruiter's email.</summary>
    public string? RecruiterEmail { get; private set; }

    /// <summary>Recruiter's phone.</summary>
    public string? RecruiterPhone { get; private set; }

    /// <summary>Recruiter's LinkedIn page.</summary>
    public string? RecruiterLinkedIn { get; private set; }

    /// <summary>Every status change, oldest first.</summary>
    public IReadOnlyList<StatusChange> Timeline => _timeline.OrderBy(c => c.Sequence).ToList();

    /// <summary>All interviews, latest first.</summary>
    public IReadOnlyList<Interview> Interviews => _interviews.OrderByDescending(i => i.StartsAtUtc).ToList();

    /// <summary>All follow-ups: open ones first, then by day.</summary>
    public IReadOnlyList<FollowUp> FollowUps => _followUps.OrderBy(f => f.DoneAtUtc is not null).ThenBy(f => f.DueOn).ToList();

    /// <summary>The offer, once there is one. It stays when the status changes later.</summary>
    public Offer? Offer { get; private set; }

    /// <summary>True when the application is closed (Rejected or Withdrawn).</summary>
    public bool IsClosed => Status is ApplicationStatus.Rejected or ApplicationStatus.Withdrawn;

    /// <summary>The timeline row of the day it was sent; null when it was never sent.</summary>
    public Guid? SentChangeId => ApplyRow?.Id;

    /// <summary>
    /// The timeline row where the application was first sent: the first one that is neither Saved nor
    /// Withdrawn. Null when it was never sent.
    /// </summary>
    private StatusChange? ApplyRow =>
        Timeline.FirstOrDefault(c => c.ToStatus is not (ApplicationStatus.Saved or ApplicationStatus.Withdrawn));

    /// <summary>Creates an application. It can start in any status except Withdrawn, so old ones can be entered too.</summary>
    /// <param name="userId">The owner.</param>
    /// <param name="details">The form fields.</param>
    /// <param name="status">The first status.</param>
    /// <param name="appliedOn">The apply date; required unless the status is Saved.</param>
    /// <param name="statusOn">For a status after Applied: the day it reached that status (default today).</param>
    /// <param name="today">Today's date.</param>
    public static JobApplication Create(
        Guid userId,
        ApplicationDetails details,
        ApplicationStatus status,
        DateOnly? appliedOn,
        DateOnly? statusOn,
        DateOnly today)
    {
        Guard.Defined(status, "Status");
        if (status == ApplicationStatus.Withdrawn)
        {
            throw new DomainException("A new application cannot start as Withdrawn.");
        }

        var application = new JobApplication { UserId = userId, Status = status };
        application.SetDetails(details);

        DateOnly occurredOn;
        if (status == ApplicationStatus.Saved)
        {
            if (appliedOn is not null)
            {
                throw new DomainException("A saved application has no apply date yet.");
            }

            occurredOn = today;
        }
        else
        {
            var applied = appliedOn ?? throw new DomainException("Apply date is required.");
            EnsureNotFuture(applied, today, "Apply date");

            occurredOn = status == ApplicationStatus.Applied ? applied : statusOn ?? today;
            EnsureNotFuture(occurredOn, today, "Status date");
            EnsureAppliedBefore(applied, occurredOn);
            application.AppliedOn = applied;
        }

        application.AddRow(from: null, status, occurredOn, note: null);
        return application;
    }

    /// <summary>Remembers which CV version its CV was copied from. Null when it was from none.</summary>
    public void ChooseCvVersion(Guid? cvVersionId) => CvVersionId = cvVersionId;

    /// <summary>Changes the form fields and the apply date. The status never changes here.</summary>
    public void Update(ApplicationDetails details, DateOnly? appliedOn, DateOnly today)
    {
        SetDetails(details);

        if (appliedOn != AppliedOn)
        {
            ChangeApplyDate(appliedOn, today);
        }
    }

    /// <summary>Moves the application to another status and adds a timeline row.</summary>
    /// <param name="to">The new status.</param>
    /// <param name="occurredOn">The day it happened (default today).</param>
    /// <param name="appliedOn">The apply date, only when the application was never sent before.</param>
    /// <param name="note">Optional note for the timeline.</param>
    /// <param name="today">Today's date.</param>
    public void ChangeStatus(ApplicationStatus to, DateOnly? occurredOn, DateOnly? appliedOn, string? note, DateOnly today)
    {
        Guard.Defined(to, "Status");
        if (to == Status)
        {
            throw new DomainException($"It is already {Status}.");
        }

        if (to == ApplicationStatus.Saved)
        {
            throw new DomainException("Use undo to go back to Saved.");
        }

        if (AppliedOn is null && to == ApplicationStatus.Rejected)
        {
            throw new DomainException("Mark it as Applied before Rejected.");
        }

        var sendsItNow = AppliedOn is null && to != ApplicationStatus.Withdrawn;
        if (appliedOn is not null && !sendsItNow)
        {
            throw new DomainException("The apply date can only be changed by editing the application.");
        }

        // Moving to Applied is the same event as applying, so both dates are one date.
        var date = occurredOn ?? (to == ApplicationStatus.Applied ? appliedOn : null) ?? today;
        EnsureNotFuture(date, today, "Status date");

        var previous = Timeline[^1];
        if (previous.ToStatus != ApplicationStatus.Saved && date < previous.OccurredOn)
        {
            throw new DomainException($"The date cannot be before the last status change ({previous.OccurredOn:d MMM yyyy}).");
        }

        if (sendsItNow)
        {
            var applied = appliedOn ?? date;
            if (to == ApplicationStatus.Applied && applied != date)
            {
                throw new DomainException("The apply date and the status date must be the same.");
            }

            EnsureAppliedBefore(applied, date);
            AppliedOn = applied;
        }

        AddRow(Status, to, date, note);
        Status = to;
    }

    /// <summary>
    /// Removes the latest timeline row and goes back to the status before it. It is for mistakes,
    /// so nothing of the undone step is kept.
    /// </summary>
    /// <param name="changeId">The row to undo; it must be the latest one.</param>
    public void UndoLastChange(Guid changeId)
    {
        var last = Timeline[^1];
        if (last.Id != changeId)
        {
            throw new DomainException("Only the latest status change can be undone.");
        }

        if (last.FromStatus is null)
        {
            throw new DomainException("The first status cannot be undone.");
        }

        if (last == ApplyRow)
        {
            if (_interviews.Count > 0 || Offer is not null)
            {
                throw new DomainException("Delete its interviews and offer first.");
            }

            AppliedOn = null;
        }

        Status = last.FromStatus.Value;
        _timeline.Remove(last);
    }

    /// <summary>Adds an interview. The application must be sent and still open.</summary>
    public Interview AddInterview(InterviewDetails details)
    {
        if (Status == ApplicationStatus.Saved || IsClosed)
        {
            throw new DomainException("Move the application to an active status first.");
        }

        var interview = new Interview(details);
        _interviews.Add(interview);
        return interview;
    }

    /// <summary>Removes an interview.</summary>
    public void RemoveInterview(Interview interview) => _interviews.Remove(interview);

    /// <summary>Adds something to do for this application.</summary>
    public FollowUp AddFollowUp(string? title, DateOnly dueOn)
    {
        var followUp = new FollowUp(title, dueOn);
        _followUps.Add(followUp);
        return followUp;
    }

    /// <summary>Adds the usual reminder after applying: "Follow up with {Company}".</summary>
    public void RemindToFollowUp(DateOnly dueOn)
    {
        if (Status != ApplicationStatus.Applied)
        {
            throw new DomainException("A follow-up reminder can only be set when the status becomes Applied.");
        }

        AddFollowUp($"Follow up with {Company}", dueOn);
    }

    /// <summary>Removes a follow-up.</summary>
    public void RemoveFollowUp(FollowUp followUp) => _followUps.Remove(followUp);

    /// <summary>Adds the offer, or changes it when there already is one.</summary>
    public void SetOffer(OfferDetails details)
    {
        if (Offer is not null)
        {
            Offer.Update(details);
            return;
        }

        if (Status != ApplicationStatus.Offer)
        {
            throw new DomainException("Move the application to Offer first.");
        }

        Offer = new Offer(details);
    }

    /// <summary>Records what the user said to the offer. Pending takes the answer back.</summary>
    public void AnswerOffer(OfferAnswer answer, DateOnly today)
    {
        if (Offer is null)
        {
            throw new DomainException("Add the offer first.");
        }

        if (Status != ApplicationStatus.Offer)
        {
            throw new DomainException("Only an offer of an application in Offer can be answered.");
        }

        Offer.SetAnswer(answer, today);
    }

    /// <summary>Removes the offer.</summary>
    public void RemoveOffer() => Offer = null;

    private void ChangeApplyDate(DateOnly? newDate, DateOnly today)
    {
        if (AppliedOn is null)
        {
            throw new DomainException("Change the status to record when you applied.");
        }

        var applied = newDate ?? throw new DomainException("The apply date cannot be removed.");
        EnsureNotFuture(applied, today, "Apply date");

        var timeline = Timeline.ToList();
        var applyRow = ApplyRow!;
        if (applyRow.ToStatus != ApplicationStatus.Applied)
        {
            EnsureAppliedBefore(applied, applyRow.OccurredOn);
            AppliedOn = applied;
            return;
        }

        // The Applied row shows the apply date, so it moves too and must stay in order.
        var index = timeline.IndexOf(applyRow);
        var before = index > 0 ? timeline[index - 1] : null;
        var after = index < timeline.Count - 1 ? timeline[index + 1] : null;

        if (before is not null && before.ToStatus != ApplicationStatus.Saved && applied < before.OccurredOn)
        {
            throw new DomainException($"The apply date cannot be before {before.OccurredOn:d MMM yyyy}, when it was {before.ToStatus}.");
        }

        if (after is not null && applied > after.OccurredOn)
        {
            throw new DomainException($"The apply date cannot be after {after.OccurredOn:d MMM yyyy}, when it moved to {after.ToStatus}.");
        }

        applyRow.MoveTo(applied);
        AppliedOn = applied;
    }

    private void SetDetails(ApplicationDetails details)
    {
        ArgumentNullException.ThrowIfNull(details);

        Company = Guard.Required(details.Company, "Company", NameMaxLength);
        Role = Guard.Required(details.Role, "Role", NameMaxLength);
        JobUrl = Guard.OptionalUrl(details.JobUrl, "Job link", UrlMaxLength);
        Location = Guard.Optional(details.Location, "Location", NameMaxLength);
        JobType = details.JobType is { } type ? Guard.Defined(type, "Job type") : null;
        WorkModel = details.WorkModel is { } model ? Guard.Defined(model, "Work model") : null;
        RoleArea = details.RoleArea is { } area ? Guard.Defined(area, "Role type") : RoleAreas.Suggest(Role);
        SalaryMin = details.SalaryMin is { } min ? Guard.Money(min, "Minimum salary") : null;
        SalaryMax = details.SalaryMax is { } max ? Guard.Money(max, "Maximum salary") : null;
        if (SalaryMin > SalaryMax)
        {
            throw new DomainException("Minimum salary cannot be more than maximum salary.");
        }

        Currency = Currencies.Check(details.Currency);
        Source = Guard.Defined(details.Source, "Source");
        DeadlineOn = details.DeadlineOn is { } deadline ? Guard.Day(deadline, "Deadline") : null;
        CvVersionId = details.CvVersionId;
        Notes = Guard.Optional(details.Notes, "Notes", NotesMaxLength);
        RecruiterName = Guard.Optional(details.RecruiterName, "Recruiter name", NameMaxLength);
        RecruiterEmail = Guard.OptionalEmail(details.RecruiterEmail, "Recruiter email", EmailMaxLength);
        RecruiterPhone = Guard.Optional(details.RecruiterPhone, "Recruiter phone", PhoneMaxLength);
        RecruiterLinkedIn = Guard.OptionalUrl(details.RecruiterLinkedIn, "Recruiter LinkedIn", UrlMaxLength);
    }

    private void AddRow(ApplicationStatus? from, ApplicationStatus to, DateOnly occurredOn, string? note)
    {
        var sequence = _timeline.Count == 0 ? 1 : _timeline.Max(c => c.Sequence) + 1;
        _timeline.Add(new StatusChange(sequence, from, to, occurredOn, note));
    }

    private static void EnsureNotFuture(DateOnly date, DateOnly today, string fieldName)
    {
        Guard.Day(date, fieldName);
        if (date > today)
        {
            throw new DomainException($"{fieldName} cannot be in the future.");
        }
    }

    private static void EnsureAppliedBefore(DateOnly appliedOn, DateOnly occurredOn)
    {
        if (appliedOn > occurredOn)
        {
            throw new DomainException("The apply date cannot be after the status date.");
        }
    }
}
