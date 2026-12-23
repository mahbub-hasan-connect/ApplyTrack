using ApplyTrack.Application.Common.Exceptions;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Common;

namespace ApplyTrack.Application.Features.Auth;

/// <summary>Sign-up, login and the signed-in person's own details.</summary>
/// <param name="accounts">Stores the login accounts.</param>
/// <param name="tokens">Issues the token the client sends on every request.</param>
public sealed class AuthService(IUserAccountService accounts, IJwtTokenGenerator tokens)
{
    /// <summary>Creates an account and signs the person in.</summary>
    /// <exception cref="DomainException">When the email is taken or the password is too weak.</exception>
    public async Task<AuthResponse> SignUpAsync(SignUpRequest request)
    {
        var result = await accounts.CreateAsync(request.FullName.Trim(), request.Email.Trim(), request.Password);
        return result.Account is null
            ? throw new DomainException(string.Join(" ", result.Errors))
            : IssueToken(result.Account);
    }

    /// <summary>Signs in. Returns null for any failure, so the caller cannot tell which part was wrong.</summary>
    public async Task<AuthResponse?> LoginAsync(LoginRequest request)
    {
        var account = await accounts.CheckPasswordAsync(request.Email.Trim(), request.Password);
        return account is null ? null : IssueToken(account);
    }

    /// <summary>The signed-in person's details.</summary>
    public async Task<UserAccount> GetMeAsync(Guid userId) =>
        await accounts.FindAsync(userId) ?? throw new NotFoundException("Account not found.");

    /// <summary>Changes the signed-in person's name.</summary>
    public async Task<UserAccount> UpdateMeAsync(Guid userId, UpdateMeRequest request) =>
        await accounts.RenameAsync(userId, request.FullName.Trim()) ?? throw new NotFoundException("Account not found.");

    private AuthResponse IssueToken(UserAccount account)
    {
        var (token, expiresAtUtc) = tokens.GenerateToken(account.Id, account.Email);
        return new AuthResponse(token, expiresAtUtc, account);
    }
}
