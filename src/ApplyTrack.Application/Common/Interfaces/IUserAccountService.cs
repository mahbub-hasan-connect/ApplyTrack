namespace ApplyTrack.Application.Common.Interfaces;

/// <summary>A login account, without anything secret.</summary>
/// <param name="Id">The user's id.</param>
/// <param name="FullName">The person's name.</param>
/// <param name="Email">Their login email.</param>
/// <param name="PhotoId">Names the current profile photo; null without one.</param>
public sealed record UserAccount(Guid Id, string FullName, string Email, Guid? PhotoId = null);

/// <summary>A profile photo.</summary>
/// <param name="Content">The picture itself.</param>
/// <param name="ContentType">"image/jpeg" or "image/png".</param>
public sealed record ProfilePhoto(byte[] Content, string ContentType);

/// <summary>The result of trying to create a login account.</summary>
/// <param name="Account">The new account, or null when it failed.</param>
/// <param name="Errors">Readable reasons when it failed.</param>
public sealed record AccountCreationResult(UserAccount? Account, IReadOnlyList<string> Errors);

/// <summary>
/// Creates and checks login accounts. Implemented in Infrastructure with ASP.NET Identity,
/// so the Application layer does not depend on it.
/// </summary>
public interface IUserAccountService
{
    /// <summary>Creates a login account.</summary>
    Task<AccountCreationResult> CreateAsync(string fullName, string email, string password);

    /// <summary>
    /// Returns the account when the email and password match, otherwise null.
    /// Repeated failures lock the account for a while, and a locked account also gives null.
    /// </summary>
    Task<UserAccount?> CheckPasswordAsync(string email, string password);

    /// <summary>Finds an account by id, or null.</summary>
    Task<UserAccount?> FindAsync(Guid userId);

    /// <summary>Changes the person's name; null when the account does not exist.</summary>
    Task<UserAccount?> RenameAsync(Guid userId, string fullName);

    /// <summary>
    /// Changes the password. Returns readable reasons when it failed, and an empty list when it worked.
    /// A wrong current password counts as a failed login, so it cannot be guessed here either.
    /// </summary>
    Task<IReadOnlyList<string>> ChangePasswordAsync(Guid userId, string currentPassword, string newPassword);

    /// <summary>
    /// A value that changes with the password, or null when the account does not exist. Every token carries it,
    /// so a token from before a password change is no longer accepted.
    /// </summary>
    Task<string?> FindSessionKeyAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>The profile photo, or null when there is none.</summary>
    Task<ProfilePhoto?> FindPhotoAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>Replaces the profile photo, or removes it with null. Null when the account does not exist.</summary>
    Task<UserAccount?> SetPhotoAsync(Guid userId, ProfilePhoto? photo, CancellationToken cancellationToken = default);
}
