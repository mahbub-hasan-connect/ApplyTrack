using System.ComponentModel.DataAnnotations;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Application.Features.Applications;

/// <summary>What the list can be sorted by.</summary>
public enum ApplicationSort
{
    /// <summary>Last changed.</summary>
    Updated,

    /// <summary>Apply date.</summary>
    Applied,

    /// <summary>Deadline.</summary>
    Deadline,

    /// <summary>Company name.</summary>
    Company,

    /// <summary>Status, in board order.</summary>
    Status,

    /// <summary>Job title.</summary>
    Role,

    /// <summary>Highest monthly salary, one currency after the other.</summary>
    Salary,

    /// <summary>The time it was added.</summary>
    Added
}

/// <summary>Sort direction.</summary>
public enum SortDirection
{
    /// <summary>Smallest first.</summary>
    Asc,

    /// <summary>Largest first.</summary>
    Desc
}

/// <summary>Search, filters, sort and page of the applications list. Read from the query string.</summary>
public sealed record ApplicationListQuery
{
    /// <summary>Text to find in company, role, location or notes, ignoring case.</summary>
    [MaxLength(200)]
    public string? Q { get; init; }

    /// <summary>Only these statuses; empty means all.</summary>
    public ApplicationStatus[] Status { get; init; } = [];

    /// <summary>Only these sources; empty means all.</summary>
    public JobSource[] Source { get; init; } = [];

    /// <summary>Only these job types; empty means all.</summary>
    public JobType[] JobType { get; init; } = [];

    /// <summary>Only these work models; empty means all.</summary>
    public WorkModel[] WorkModel { get; init; } = [];

    /// <summary>Only these kinds of work; empty means all.</summary>
    public RoleArea[] RoleArea { get; init; } = [];

    /// <summary>Only applications that used this CV version.</summary>
    public Guid? CvVersionId { get; init; }

    /// <summary>What to sort by.</summary>
    public ApplicationSort Sort { get; init; } = ApplicationSort.Updated;

    /// <summary>Sort direction.</summary>
    public SortDirection Dir { get; init; } = SortDirection.Desc;

    /// <summary>Page number, from 1.</summary>
    [Range(1, 100_000)]
    public int Page { get; init; } = 1;

    /// <summary>Rows per page.</summary>
    [Range(1, 100)]
    public int PageSize { get; init; } = 25;
}
