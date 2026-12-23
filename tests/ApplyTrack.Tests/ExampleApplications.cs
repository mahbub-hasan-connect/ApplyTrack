using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;
using static ApplyTrack.Domain.Enums.ApplicationStatus;

namespace ApplyTrack.Tests;

/// <summary>The worked example of the specification: eight applications, seen on Wednesday 23 December 2026.</summary>
internal static class ExampleApplications
{
    public static readonly DateOnly Today = new(2026, 12, 23);

    public static IReadOnlyList<JobApplication> All() =>
    [
        New("A", JobSource.LinkedIn, null),
        New("B", JobSource.LinkedIn, new(2026, 12, 21)),
        New("C", JobSource.Bdjobs, new(2026, 12, 15), (Assessment, new(2026, 12, 18))),
        New("D", JobSource.LinkedIn, new(2026, 12, 8), (ApplicationStatus.Interview, new(2026, 12, 16))),
        New("E", JobSource.Referral, new(2026, 12, 1), (ApplicationStatus.Interview, new(2026, 12, 7)), (ApplicationStatus.Offer, new(2026, 12, 14))),
        New("F", JobSource.Bdjobs, new(2026, 12, 2), (Rejected, new(2026, 12, 10))),
        New("G", JobSource.LinkedIn, new(2026, 11, 30), (ApplicationStatus.Interview, new(2026, 12, 6)), (Rejected, new(2026, 12, 12))),
        New("H", JobSource.Other, null, (Withdrawn, new(2026, 12, 20)))
    ];

    /// <summary>One application: saved, or applied on a day, and then moved on.</summary>
    public static JobApplication New(
        string company,
        JobSource source,
        DateOnly? appliedOn,
        params (ApplicationStatus Status, DateOnly On)[] moves)
    {
        // Created on an early day, so later moves can have any date.
        var application = JobApplication.Create(
            Guid.NewGuid(), new ApplicationDetails { Company = company, Role = "Developer", Source = source },
            appliedOn is null ? Saved : Applied, appliedOn, null, appliedOn ?? new DateOnly(2026, 11, 1));
        foreach (var (status, on) in moves)
        {
            application.ChangeStatus(status, on, null, null, Today);
        }

        return application;
    }
}
