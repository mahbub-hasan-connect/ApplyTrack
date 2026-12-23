using Microsoft.AspNetCore.Identity;

namespace ApplyTrack.Infrastructure.Identity;

/// <summary>
/// The login account managed by ASP.NET Core Identity: email, hashed password, lockout state.
/// </summary>
/// <remarks>
/// The Domain layer never references this type. Its entities only store the user's id,
/// because how someone logs in is a technical detail.
/// </remarks>
public sealed class ApplicationUser : IdentityUser<Guid>
{
    /// <summary>The person's name, shown in the app.</summary>
    public string FullName { get; set; } = string.Empty;
}
