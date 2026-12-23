using ApplyTrack.Application.Common;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.Export;

/// <summary>One column of the exported applications.</summary>
/// <param name="Header">Text in the first row.</param>
/// <param name="Value">Reads the cell: a string, a <see cref="DateOnly"/>, a <see cref="decimal"/> or null.</param>
public sealed record ExportColumn(string Header, Func<JobApplication, object?> Value);

/// <summary>The columns of the export. Excel and CSV use the same list, so they never differ.</summary>
public static class ExportColumns
{
    /// <summary>All columns, in order.</summary>
    /// <param name="cvVersionNames">Names of the user's CV versions by id.</param>
    public static IReadOnlyList<ExportColumn> For(IReadOnlyDictionary<Guid, string> cvVersionNames) =>
    [
        new("Company", a => a.Company),
        new("Role", a => a.Role),
        new("Status", a => a.Status.ToString()),
        new("Source", a => a.Source.Label()),
        new("Job type", a => a.JobType?.Label()),
        new("Work model", a => a.WorkModel?.ToString()),
        new("Location", a => a.Location),
        new("Applied on", a => a.AppliedOn),
        new("Deadline", a => a.DeadlineOn),
        new("Salary min", a => a.SalaryMin),
        new("Salary max", a => a.SalaryMax),
        new("Currency", a => a.Currency),
        new("CV version", a => a.CvVersionId is { } id ? cvVersionNames.GetValueOrDefault(id) : null),
        new("Recruiter", a => a.RecruiterName),
        new("Recruiter email", a => a.RecruiterEmail),
        new("Recruiter phone", a => a.RecruiterPhone),
        new("Job link", a => a.JobUrl),
        new("Notes", a => a.Notes),
        new("Role type", a => a.RoleArea.Label())
    ];
}
