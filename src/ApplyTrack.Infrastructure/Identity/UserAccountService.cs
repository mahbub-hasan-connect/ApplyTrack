using ApplyTrack.Application.Common.Interfaces;
using Microsoft.AspNetCore.Identity;

namespace ApplyTrack.Infrastructure.Identity;

/// <summary>ASP.NET Identity implementation of <see cref="IUserAccountService"/>.</summary>
/// <param name="userManager">Identity's account manager (password rules, unique email, hashing, lockout).</param>
internal sealed class UserAccountService(UserManager<ApplicationUser> userManager) : IUserAccountService
{
    /// <inheritdoc />
    public async Task<AccountCreationResult> CreateAsync(string fullName, string email, string password)
    {
        var user = new ApplicationUser { UserName = email, Email = email, FullName = fullName };
        var result = await userManager.CreateAsync(user, password);
        if (result.Succeeded)
        {
            return new AccountCreationResult(ToAccount(user), []);
        }

        // Identity reports a taken email twice (as user name and as email), so say it once.
        var errors = result.Errors
            .Select(e => e.Code.StartsWith("Duplicate", StringComparison.Ordinal) ? "This email is already registered." : e.Description)
            .Distinct()
            .ToList();
        return new AccountCreationResult(null, errors);
    }

    /// <inheritdoc />
    public async Task<UserAccount?> CheckPasswordAsync(string email, string password)
    {
        var user = await userManager.FindByEmailAsync(email);
        if (user is null || await userManager.IsLockedOutAsync(user))
        {
            return null;
        }

        if (!await userManager.CheckPasswordAsync(user, password))
        {
            await userManager.AccessFailedAsync(user);
            return null;
        }

        await userManager.ResetAccessFailedCountAsync(user);
        return ToAccount(user);
    }

    /// <inheritdoc />
    public async Task<UserAccount?> FindAsync(Guid userId)
    {
        var user = await userManager.FindByIdAsync(userId.ToString());
        return user is null ? null : ToAccount(user);
    }

    /// <inheritdoc />
    public async Task<UserAccount?> RenameAsync(Guid userId, string fullName)
    {
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is null)
        {
            return null;
        }

        user.FullName = fullName;
        await userManager.UpdateAsync(user);
        return ToAccount(user);
    }

    private static UserAccount ToAccount(ApplicationUser user) => new(user.Id, user.FullName, user.Email!);
}
