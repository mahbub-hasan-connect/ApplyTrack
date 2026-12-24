using System.ComponentModel.DataAnnotations;
using ApplyTrack.Application.Common.Interfaces;

namespace ApplyTrack.Application.Features.Auth;

// Request and response shapes for the account endpoints.

/// <summary>Body of "sign up".</summary>
/// <param name="FullName">The person's name.</param>
/// <param name="Email">Login email, unique in the app.</param>
/// <param name="Password">At least 8 characters with upper case, lower case and a digit.</param>
public sealed record SignUpRequest(
    [Required, MaxLength(100)] string FullName,
    [Required, EmailAddress, MaxLength(256)] string Email,
    [Required, MaxLength(128)] string Password);

/// <summary>Body of "log in".</summary>
/// <param name="Email">The account's email.</param>
/// <param name="Password">The account's password.</param>
public sealed record LoginRequest(
    [Required, EmailAddress] string Email,
    [Required] string Password);

/// <summary>Body of "change my name".</summary>
/// <param name="FullName">The new name.</param>
public sealed record UpdateMeRequest([Required, MaxLength(100)] string FullName);

/// <summary>Body of "change my password".</summary>
/// <param name="CurrentPassword">The password used until now.</param>
/// <param name="NewPassword">At least 8 characters with upper case, lower case and a digit.</param>
public sealed record ChangePasswordRequest(
    [Required, MaxLength(128)] string CurrentPassword,
    [Required, MaxLength(128)] string NewPassword);

/// <summary>Returned after a successful sign-up or login.</summary>
/// <param name="Token">Sent on every later request as <c>Authorization: Bearer &lt;token&gt;</c>.</param>
/// <param name="ExpiresAtUtc">When the token stops working (UTC).</param>
/// <param name="User">Who signed in.</param>
public sealed record AuthResponse(string Token, DateTime ExpiresAtUtc, UserAccount User);
