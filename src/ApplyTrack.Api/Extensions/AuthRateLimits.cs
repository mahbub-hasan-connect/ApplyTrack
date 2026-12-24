using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ApplyTrack.Api.Extensions;

/// <summary>Limits how often one address may try to sign in or sign up, so passwords cannot be guessed at speed.</summary>
public static class AuthRateLimits
{
    /// <summary>Policy for signing in.</summary>
    public const string SignIn = "sign-in";

    /// <summary>Policy for creating an account.</summary>
    public const string SignUp = "sign-up";

    /// <summary>Adds both limits. The numbers come from the "RateLimits" settings.</summary>
    /// <param name="services">The service collection to add to.</param>
    /// <param name="configuration">App configuration.</param>
    /// <returns>The same collection, so calls can be chained.</returns>
    public static IServiceCollection AddAuthRateLimits(this IServiceCollection services, IConfiguration configuration)
    {
        var signInPerMinute = configuration.GetValue("RateLimits:SignInPerMinute", 10);
        var signUpPerHour = configuration.GetValue("RateLimits:SignUpPerHour", 10);

        return services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy(SignIn, context => PerAddress(context, signInPerMinute, TimeSpan.FromMinutes(1)));
            options.AddPolicy(SignUp, context => PerAddress(context, signUpPerHour, TimeSpan.FromHours(1)));
            options.OnRejected = async (rejected, cancellationToken) =>
            {
                if (rejected.Lease.TryGetMetadata(MetadataName.RetryAfter, out var wait))
                {
                    rejected.HttpContext.Response.Headers.RetryAfter = Math.Ceiling(wait.TotalSeconds).ToString(CultureInfo.InvariantCulture);
                }

                await rejected.HttpContext.RequestServices.GetRequiredService<IProblemDetailsService>().TryWriteAsync(new ProblemDetailsContext
                {
                    HttpContext = rejected.HttpContext,
                    ProblemDetails = new ProblemDetails
                    {
                        Status = StatusCodes.Status429TooManyRequests,
                        Title = "Too many attempts",
                        Detail = "Too many attempts. Wait a while, then try again."
                    }
                });
            };
        });
    }

    private static RateLimitPartition<string> PerAddress(HttpContext context, int limit, TimeSpan window) =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = limit, Window = window });
}
