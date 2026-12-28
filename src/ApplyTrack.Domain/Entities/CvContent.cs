using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Domain.Entities;

/// <summary>
/// Everything a CV can say. The profile has one, and every CV made in the app has its own copy, so a change in one
/// place never changes another.
/// </summary>
public sealed record CvContent
{
    /// <summary>The most entries one part can hold.</summary>
    public const int MaxEntries = 40;

    /// <summary>Name, contact details and the optional personal details.</summary>
    public CvPersonal Personal { get; init; } = new();

    /// <summary>Which personal details are printed. The name always is.</summary>
    public IReadOnlyList<CvField> Shown { get; init; } = [];

    /// <summary>Every part once, in the order they are printed.</summary>
    public IReadOnlyList<CvSection> Sections { get; init; } = [];

    /// <summary>What a new CV prints: the usual contact details and nothing more private.</summary>
    public static IReadOnlyList<CvField> UsuallyShown { get; } = [CvField.Email, CvField.Phone, CvField.City, CvField.Links];

    /// <summary>An empty profile with the name and email of the account.</summary>
    public static CvContent StartOf(string? fullName, string? email) =>
        new CvContent { Personal = new CvPersonal { FullName = fullName, Email = email }, Shown = UsuallyShown }.Checked();

    /// <summary>A CV made from this profile: all of it, except what is private or belongs to other people.</summary>
    public CvContent ToNewCv() => this with
    {
        Shown = UsuallyShown,
        Sections = Sections
            .Select(s => s with
            {
                IsIncluded = s.Kind != CvSectionKind.References,
                Entries = s.Entries.Select(e => e with { IsIncluded = true }).ToList()
            })
            .ToList()
    };

    /// <summary>The same content with trimmed texts and every part present.</summary>
    /// <exception cref="DomainException">When a text is too long, a name is missing or a value is not valid.</exception>
    public CvContent Checked()
    {
        var sections = (Sections ?? []).Where(s => s is not null).Select(s => s.Checked()).ToList();
        if (sections.Select(s => s.Kind).Distinct().Count() != sections.Count)
        {
            throw new DomainException("Every part can be in a CV only once.");
        }

        var missing = Enum.GetValues<CvSectionKind>()
            .Where(kind => sections.All(s => s.Kind != kind))
            .Select(kind => new CvSection { Kind = kind, IsIncluded = kind != CvSectionKind.References });

        return new CvContent
        {
            Personal = (Personal ?? new()).Checked(),
            Shown = (Shown ?? []).Select(f => Guard.Defined(f, "Personal detail")).Distinct().Order().ToList(),
            Sections = [.. sections, .. missing]
        };
    }
}

/// <summary>The person's own details. Only the first group is usual on a CV; the rest is optional.</summary>
public sealed record CvPersonal
{
    private const int LineMaxLength = 150;

    /// <summary>Full name.</summary>
    public string? FullName { get; init; }

    /// <summary>For example "Backend Developer".</summary>
    public string? Title { get; init; }

    /// <summary>Email for employers. It can differ from the one used to sign in.</summary>
    public string? Email { get; init; }

    /// <summary>Phone number.</summary>
    public string? Phone { get; init; }

    /// <summary>City or area.</summary>
    public string? City { get; init; }

    /// <summary>Web addresses such as LinkedIn and GitHub, one per line.</summary>
    public string? Links { get; init; }

    /// <summary>A few lines about the person.</summary>
    public string? Summary { get; init; }

    /// <summary>Full home address.</summary>
    public string? HomeAddress { get; init; }

    /// <summary>Father's name.</summary>
    public string? FathersName { get; init; }

    /// <summary>Mother's name.</summary>
    public string? MothersName { get; init; }

    /// <summary>Phone number of a parent or guardian.</summary>
    public string? ParentPhone { get; init; }

    /// <summary>Date of birth, the way it should be printed.</summary>
    public string? DateOfBirth { get; init; }

    /// <summary>Gender.</summary>
    public string? Gender { get; init; }

    /// <summary>Marital status.</summary>
    public string? MaritalStatus { get; init; }

    /// <summary>Nationality.</summary>
    public string? Nationality { get; init; }

    /// <summary>Anything else a job asks for, one per line.</summary>
    public string? OtherDetails { get; init; }

    internal CvPersonal Checked() => new()
    {
        FullName = Guard.Required(FullName, "Full name", 100),
        Title = Guard.Optional(Title, "Professional title", LineMaxLength),
        Email = Guard.OptionalEmail(Email, "Email", 256),
        Phone = Guard.Optional(Phone, "Phone", 40),
        City = Guard.Optional(City, "City", LineMaxLength),
        Links = Guard.Optional(Links, "Links", 600),
        Summary = Guard.Optional(Summary, "Summary", 2000),
        HomeAddress = Guard.Optional(HomeAddress, "Full home address", 300),
        FathersName = Guard.Optional(FathersName, "Father's name", LineMaxLength),
        MothersName = Guard.Optional(MothersName, "Mother's name", LineMaxLength),
        ParentPhone = Guard.Optional(ParentPhone, "Parent or guardian phone", 40),
        DateOfBirth = Guard.Optional(DateOfBirth, "Date of birth", 40),
        Gender = Guard.Optional(Gender, "Gender", 40),
        MaritalStatus = Guard.Optional(MaritalStatus, "Marital status", 40),
        Nationality = Guard.Optional(Nationality, "Nationality", 60),
        OtherDetails = Guard.Optional(OtherDetails, "Other details", 600)
    };
}

/// <summary>One part of a CV, such as Education.</summary>
public sealed record CvSection
{
    /// <summary>Which part it is.</summary>
    public CvSectionKind Kind { get; init; }

    /// <summary>True when the CV prints it.</summary>
    public bool IsIncluded { get; init; } = true;

    /// <summary>What is in it. Empty for the summary, which is a personal detail.</summary>
    public IReadOnlyList<CvEntry> Entries { get; init; } = [];

    internal CvSection Checked()
    {
        var entries = (Entries ?? []).Where(e => e is not null).Select(e => e.Checked(Kind)).ToList();
        if (entries.Count > CvContent.MaxEntries)
        {
            throw new DomainException($"One part can have at most {CvContent.MaxEntries} entries.");
        }

        if (entries.Select(e => e.Id).Distinct().Count() != entries.Count)
        {
            throw new DomainException("Two entries have the same id.");
        }

        return new CvSection { Kind = Guard.Defined(Kind, "Part"), IsIncluded = IsIncluded, Entries = entries };
    }
}

/// <summary>One job, degree, group of skills, project, certificate or reference.</summary>
/// <remarks>All kinds share these fields. The website gives each of them the label that fits.</remarks>
public sealed record CvEntry
{
    /// <summary>Stays the same in every copy, so a CV knows which entries of the profile it has.</summary>
    public Guid Id { get; init; }

    /// <summary>True when the CV prints it.</summary>
    public bool IsIncluded { get; init; } = true;

    /// <summary>Job title, degree, group of skills, or name.</summary>
    public string? Title { get; init; }

    /// <summary>Company, school, tools, issuer, or role of a reference.</summary>
    public string? Subtitle { get; init; }

    /// <summary>City, or the result of a degree.</summary>
    public string? Place { get; init; }

    /// <summary>For work: full-time, internship and so on.</summary>
    public string? JobType { get; init; }

    /// <summary>First month or year, the way it should be printed.</summary>
    public string? From { get; init; }

    /// <summary>Last month or year, or "now".</summary>
    public string? To { get; init; }

    /// <summary>Web address.</summary>
    public string? Url { get; init; }

    /// <summary>Email of a reference.</summary>
    public string? Email { get; init; }

    /// <summary>Phone of a reference.</summary>
    public string? Phone { get; init; }

    /// <summary>Free text: one point per line, or the skills of a group.</summary>
    public string? Text { get; init; }

    internal CvEntry Checked(CvSectionKind kind) => new()
    {
        Id = Id == Guid.Empty ? Guid.NewGuid() : Id,
        IsIncluded = IsIncluded,
        Title = Guard.Required(Title, kind == CvSectionKind.Skills ? "Group" : "Name or title", 150),
        Subtitle = Guard.Optional(Subtitle, "Second line", 200),
        Place = Guard.Optional(Place, "Place or result", 100),
        JobType = Guard.Optional(JobType, "Job type", 40),
        From = Guard.Optional(From, "From", 30),
        To = Guard.Optional(To, "To", 30),
        Url = Guard.Optional(Url, "Web address", 300),
        Email = Guard.OptionalEmail(Email, "Email", 256),
        Phone = Guard.Optional(Phone, "Phone", 40),
        Text = Guard.Optional(Text, "Description", 2000)
    };
}
