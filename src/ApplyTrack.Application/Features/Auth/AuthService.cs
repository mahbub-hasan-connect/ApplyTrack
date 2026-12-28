using ApplyTrack.Application.Common.Exceptions;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Common;

namespace ApplyTrack.Application.Features.Auth;

/// <summary>Sign-up, login and the signed-in person's own details.</summary>
/// <param name="accounts">Stores the login accounts.</param>
/// <param name="tokens">Issues the token the client sends on every request.</param>
public sealed class AuthService(IUserAccountService accounts, IJwtTokenGenerator tokens)
{
    /// <summary>The largest profile photo, in bytes (2 MB).</summary>
    public const int PhotoMaxBytes = 2 * 1024 * 1024;

    /// <summary>What a person reads when the photo is too large.</summary>
    public const string PhotoTooLarge = "The photo can be 2 MB at most.";

    /// <summary>Creates an account and signs the person in.</summary>
    /// <exception cref="DomainException">When the email is taken or the password is too weak.</exception>
    public async Task<AuthResponse> SignUpAsync(SignUpRequest request)
    {
        var result = await accounts.CreateAsync(request.FullName.Trim(), request.Email.Trim(), request.Password);
        return result.Account is null
            ? throw new DomainException(string.Join(" ", result.Errors))
            : await IssueTokenAsync(result.Account);
    }

    /// <summary>Signs in. Returns null for any failure, so the caller cannot tell which part was wrong.</summary>
    public async Task<AuthResponse?> LoginAsync(LoginRequest request)
    {
        var account = await accounts.CheckPasswordAsync(request.Email.Trim(), request.Password);
        return account is null ? null : await IssueTokenAsync(account);
    }

    /// <summary>The signed-in person's details.</summary>
    public async Task<UserAccount> GetMeAsync(Guid userId) =>
        await accounts.FindAsync(userId) ?? throw new NotFoundException("Account not found.");

    /// <summary>Changes the signed-in person's name.</summary>
    public async Task<UserAccount> UpdateMeAsync(Guid userId, UpdateMeRequest request) =>
        await accounts.RenameAsync(userId, request.FullName.Trim()) ?? throw new NotFoundException("Account not found.");

    /// <summary>
    /// Changes the signed-in person's password. Every token from before stops working, so the answer has a new one.
    /// </summary>
    /// <exception cref="DomainException">When the current password is wrong or the new one is too weak.</exception>
    public async Task<AuthResponse> ChangePasswordAsync(Guid userId, ChangePasswordRequest request)
    {
        var errors = await accounts.ChangePasswordAsync(userId, request.CurrentPassword, request.NewPassword);
        if (errors.Count > 0)
        {
            throw new DomainException(string.Join(" ", errors));
        }

        return await IssueTokenAsync(await GetMeAsync(userId));
    }

    /// <summary>The signed-in person's photo.</summary>
    public async Task<ProfilePhoto> GetPhotoAsync(Guid userId, CancellationToken cancellationToken = default) =>
        await accounts.FindPhotoAsync(userId, cancellationToken) ?? throw new NotFoundException("There is no photo.");

    /// <summary>Replaces the signed-in person's photo. Only a real JPG or PNG is accepted, whatever the file is called.</summary>
    /// <exception cref="DomainException">When the file is too large or not a JPG or PNG.</exception>
    public async Task<UserAccount> SetPhotoAsync(Guid userId, byte[] content, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(content);
        if (content.Length > PhotoMaxBytes)
        {
            throw new DomainException(PhotoTooLarge);
        }

        var contentType = PictureType(content) ?? throw new DomainException("Choose a JPG or PNG picture.");
        return await accounts.SetPhotoAsync(userId, new ProfilePhoto(content, contentType), cancellationToken)
            ?? throw new NotFoundException("Account not found.");
    }

    /// <summary>Removes the signed-in person's photo.</summary>
    public async Task<UserAccount> RemovePhotoAsync(Guid userId, CancellationToken cancellationToken = default) =>
        await accounts.SetPhotoAsync(userId, null, cancellationToken) ?? throw new NotFoundException("Account not found.");

    /// <summary>The type that the first bytes of a picture tell, or null for anything else.</summary>
    private static string? PictureType(ReadOnlySpan<byte> content) =>
        content.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]) ? "image/jpeg"
        : content.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) ? "image/png"
        : null;

    private async Task<AuthResponse> IssueTokenAsync(UserAccount account)
    {
        var sessionKey = await accounts.FindSessionKeyAsync(account.Id) ?? throw new NotFoundException("Account not found.");
        var (token, expiresAtUtc) = tokens.GenerateToken(account.Id, account.Email, sessionKey);
        return new AuthResponse(token, expiresAtUtc, account);
    }
}
