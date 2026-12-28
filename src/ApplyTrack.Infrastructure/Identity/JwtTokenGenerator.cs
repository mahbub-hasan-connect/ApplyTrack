using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using ApplyTrack.Application.Common.Interfaces;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace ApplyTrack.Infrastructure.Identity;

/// <summary>Creates signed JWTs using the symmetric key configured in <see cref="JwtSettings"/>.</summary>
/// <param name="jwtOptions">The bound "Jwt" configuration section.</param>
/// <param name="timeProvider">Source of the current time.</param>
internal sealed class JwtTokenGenerator(IOptions<JwtSettings> jwtOptions, TimeProvider timeProvider) : IJwtTokenGenerator
{
    private readonly JwtSettings _settings = jwtOptions.Value;

    /// <inheritdoc />
    public (string Token, DateTime ExpiresAtUtc) GenerateToken(Guid userId, string email, string sessionKey)
    {
        var expiresAtUtc = timeProvider.GetUtcNow().UtcDateTime.AddMinutes(_settings.ExpiryMinutes);

        Claim[] claims =
        [
            new Claim(JwtRegisteredClaimNames.Sub, userId.ToString()),
            new Claim(ClaimTypes.NameIdentifier, userId.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, email),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new Claim(JwtSettings.SessionKeyClaim, sessionKey),
        ];

        var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_settings.Key));
        var credentials = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _settings.Issuer,
            audience: _settings.Audience,
            claims: claims,
            expires: expiresAtUtc,
            signingCredentials: credentials);

        var encodedToken = new JwtSecurityTokenHandler().WriteToken(token);
        return (encodedToken, expiresAtUtc);
    }
}
