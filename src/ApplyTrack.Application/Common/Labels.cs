using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Application.Common;

/// <summary>Readable names for the values whose code name is not already a normal word. Used in files the user downloads.</summary>
public static class Labels
{
    /// <summary>"Company website" and so on.</summary>
    public static string Label(this JobSource source) =>
        source == JobSource.CompanyWebsite ? "Company website" : source.ToString();

    /// <summary>"Full-time" and so on.</summary>
    public static string Label(this JobType type) => type switch
    {
        JobType.FullTime => "Full-time",
        JobType.PartTime => "Part-time",
        _ => type.ToString()
    };

    /// <summary>"AI and data" and so on.</summary>
    public static string Label(this RoleArea area) => area switch
    {
        RoleArea.AiData => "AI and data",
        RoleArea.ItSecurity => "IT and security",
        RoleArea.BusinessSales => "Business and sales",
        RoleArea.HumanResources => "HR",
        _ => area.ToString()
    };

    /// <summary>"HR screen" and so on.</summary>
    public static string Label(this InterviewRound round) => round switch
    {
        InterviewRound.HrScreen => "HR screen",
        InterviewRound.SystemDesign => "System design",
        InterviewRound.HiringManager => "Hiring manager",
        _ => round.ToString()
    };
}
