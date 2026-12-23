using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Domain.Services;

/// <summary>Suggests the role area from a job title, so the user does not have to choose one every time.</summary>
public static class RoleAreas
{
    // Words to look for, in this order: the first area with a match wins. That is why "Business Development" and
    // "AI Developer" come before the software words. A space at an end means the word starts or stops there,
    // so " ai " does not match "email" and " develop" does match "developer".
    private static readonly (RoleArea Area, string[] Words)[] Rules =
    [
        (RoleArea.BusinessSales, [" business", " sales"]),
        (RoleArea.AiData, [" ai ", " ml ", " llm", " artificial intelligence", " machine learning", " deep learning", " data scien", " data analy", " data engineer"]),
        (RoleArea.Marketing, [" marketing", " social media", " content", " seo ", " brand"]),
        (RoleArea.HumanResources, [" hr ", " human resource", " talent", " recruit"]),
        (RoleArea.Software, [" software", " developer", " programmer", " frontend", " front end", " backend", " back end", " full stack", " fullstack", " database", " devops", " web ", " mobile app", " android", " ios ", " qa ", " sqa "]),
        (RoleArea.ItSecurity, [" it ", " cyber", " security", " network", " system admin", " system engineer", " support engineer"]),
        (RoleArea.Design, [" design", " graphic", " visualizer", " video editor", " ui ", " ux "]),
        (RoleArea.Finance, [" account", " financ", " audit", " tax "]),
        (RoleArea.Operations, [" operation", " admin", " supply chain", " customer"])
    ];

    /// <summary>The area that fits the title best, or Other when no word is known.</summary>
    /// <param name="role">The job title.</param>
    public static RoleArea Suggest(string role)
    {
        var words = new string(role.Select(c => char.IsLetterOrDigit(c) ? char.ToLowerInvariant(c) : ' ').ToArray());
        var text = $" {string.Join(' ', words.Split(' ', StringSplitOptions.RemoveEmptyEntries))} ";
        foreach (var (area, known) in Rules)
        {
            if (known.Any(word => text.Contains(word, StringComparison.Ordinal)))
            {
                return area;
            }
        }

        return RoleArea.Other;
    }
}
