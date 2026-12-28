using System.Security.Claims;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Infrastructure.Identity;
using Microsoft.AspNetCore.Authentication.JwtBearer;

namespace ApplyTrack.Api.Extensions;

/// <summary>Checks that a token still belongs to the account's current password.</summary>
internal static class SessionCheck
{
    /// <summary>Refuses the token when the password was changed after it was made, or the account is gone.</summary>
    /// <param name="context">The token whose signature and dates are already checked.</param>
    public static async Task RunAsync(TokenValidatedContext context)
    {
        var accounts = context.HttpContext.RequestServices.GetRequiredService<IUserAccountService>();
        var current = Guid.TryParse(context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var userId)
            ? await accounts.FindSessionKeyAsync(userId, context.HttpContext.RequestAborted)
            : null;

        if (current is null || context.Principal!.FindFirstValue(JwtSettings.SessionKeyClaim) != current)
        {
            context.Fail("The session has ended.");
        }
    }
}
