using System.Security.Cryptography;
using System.Text;
using ApplyTrack.Application.Common.Exceptions;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace ApplyTrack.Infrastructure.Identity;

/// <summary>ASP.NET Identity implementation of <see cref="IUserAccountService"/>.</summary>
/// <param name="userManager">Identity's account manager (password rules, unique email, hashing, lockout).</param>
/// <param name="dbContext">Stores the profile photos.</param>
internal sealed class UserAccountService(UserManager<ApplicationUser> userManager, AppDbContext dbContext) : IUserAccountService
{
    private const string EmailTaken = "This email is already registered.";

    /// <inheritdoc />
    public async Task<AccountCreationResult> CreateAsync(string fullName, string email, string password)
    {
        var user = new ApplicationUser { UserName = email, Email = email, FullName = fullName };
        IdentityResult result;
        try
        {
            result = await userManager.CreateAsync(user, password);
        }
        catch (DbUpdateException exception) when (DatabaseConflict.Is(exception))
        {
            // Two sign-ups with the same email at the same moment: the database lets only one in.
            return new AccountCreationResult(null, [EmailTaken]);
        }

        if (result.Succeeded)
        {
            return new AccountCreationResult(ToAccount(user), []);
        }

        // Identity reports a taken email twice (as user name and as email), so say it once.
        var errors = result.Errors
            .Select(e => e.Code.StartsWith("Duplicate", StringComparison.Ordinal) ? EmailTaken : e.Description)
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
        await SaveAsync(user);
        return ToAccount(user);
    }

    /// <inheritdoc />
    public async Task<IReadOnlyList<string>> ChangePasswordAsync(Guid userId, string currentPassword, string newPassword)
    {
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is null)
        {
            return ["Account not found."];
        }

        if (await userManager.IsLockedOutAsync(user))
        {
            return ["Too many wrong passwords. Try again in 15 minutes."];
        }

        if (!await userManager.CheckPasswordAsync(user, currentPassword))
        {
            await userManager.AccessFailedAsync(user);
            return ["The current password is not right."];
        }

        await userManager.ResetAccessFailedCountAsync(user);
        var result = await userManager.ChangePasswordAsync(user, currentPassword, newPassword);
        return result.Errors.Select(e => e.Description).ToList();
    }

    /// <inheritdoc />
    public async Task<string?> FindSessionKeyAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        // Identity gives an account a new stamp with every password. Only its hash leaves the server.
        var stamp = await dbContext.Users.Where(u => u.Id == userId).Select(u => u.SecurityStamp).SingleOrDefaultAsync(cancellationToken);
        return stamp is null ? null : Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(stamp)));
    }

    /// <inheritdoc />
    public Task<ProfilePhoto?> FindPhotoAsync(Guid userId, CancellationToken cancellationToken = default) =>
        dbContext.UserPhotos.Where(p => p.UserId == userId).Select(p => new ProfilePhoto(p.Content, p.ContentType)).SingleOrDefaultAsync(cancellationToken);

    /// <inheritdoc />
    public async Task<UserAccount?> SetPhotoAsync(Guid userId, ProfilePhoto? photo, CancellationToken cancellationToken = default)
    {
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is null)
        {
            return null;
        }

        var stored = await dbContext.UserPhotos.SingleOrDefaultAsync(p => p.UserId == userId, cancellationToken);
        if (photo is null)
        {
            if (stored is not null)
            {
                dbContext.UserPhotos.Remove(stored);
            }
        }
        else
        {
            if (stored is null)
            {
                stored = new UserPhoto { UserId = userId };
                dbContext.UserPhotos.Add(stored);
            }

            stored.Content = photo.Content;
            stored.ContentType = photo.ContentType;
        }

        // The account and the photo share one database context, so both are saved together.
        user.PhotoId = photo is null ? null : Guid.NewGuid();
        await SaveAsync(user);
        return ToAccount(user);
    }

    /// <summary>Identity reports a change made elsewhere at the same moment as a failed result, not as an exception.</summary>
    private async Task SaveAsync(ApplicationUser user)
    {
        if (!(await userManager.UpdateAsync(user)).Succeeded)
        {
            throw new ConflictException("Your account was changed at the same moment. Reload the page and try again.");
        }
    }

    private static UserAccount ToAccount(ApplicationUser user) => new(user.Id, user.FullName, user.Email!, user.PhotoId);
}
