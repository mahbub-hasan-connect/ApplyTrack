using System.Net;
using ApplyTrack.Infrastructure;
using ApplyTrack.Infrastructure.Identity;
using ApplyTrack.Infrastructure.Persistence;

namespace ApplyTrack.Api.Extensions;

/// <summary>
/// Finds wrong server settings before the app starts, and shows them on a plain page. Without this a web host
/// shows only "500.30, app failed to start". The page names a setting but never shows its value.
/// </summary>
public static class StartupProblems
{
    /// <summary>Checks the settings that the app cannot start without.</summary>
    /// <param name="configuration">The app's settings.</param>
    /// <returns>One sentence for each problem. Empty when all is well.</returns>
    public static IReadOnlyList<string> Find(IConfiguration configuration)
    {
        var problems = new List<string>();
        if (DatabaseStartup.FindProblem(configuration.GetConnectionString(DependencyInjection.ConnectionStringName)) is { } problem)
        {
            problems.Add($"ConnectionStrings__{DependencyInjection.ConnectionStringName} {problem}");
        }

        var key = configuration[$"{JwtSettings.SectionName}:Key"] ?? string.Empty;
        if (key.Length < 32)
        {
            problems.Add(key.Length == 0 ? "Jwt__Key is missing." : "Jwt__Key is shorter than 32 characters.");
        }

        foreach (var name in new[] { "Database:MigrateOnStart", "RequireHttps" })
        {
            if (configuration[name] is { Length: > 0 } value && !bool.TryParse(value, out _))
            {
                problems.Add($"{name.Replace(":", "__", StringComparison.Ordinal)} must be true or false.");
            }
        }

        return problems;
    }

    /// <summary>Runs a small site that answers every address with the problems, until the server restarts the app.</summary>
    /// <param name="args">The arguments of the program.</param>
    /// <param name="problems">What is wrong.</param>
    /// <returns>A task that ends when the app stops.</returns>
    public static async Task ShowAsync(string[] args, IReadOnlyList<string> problems)
    {
        await using var app = WebApplication.CreateBuilder(args).Build();
        foreach (var problem in problems)
        {
            app.Logger.LogCritical("ApplyTrack cannot start: {Problem}", problem);
        }

        var page = $"""
            <!DOCTYPE html>
            <html lang="en">
            <head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ApplyTrack cannot start</title></head>
            <body style="font-family:'Segoe UI',sans-serif;max-width:640px;margin:48px auto;padding:0 16px;line-height:1.6">
            <h1 style="font-size:24px">ApplyTrack cannot start yet</h1>
            <ul>{string.Concat(problems.Select(p => $"<li>{WebUtility.HtmlEncode(p)}</li>"))}</ul>
            <p>Correct this in the settings of the server, then restart the app.</p>
            </body>
            </html>
            """;
        app.Run(async context =>
        {
            context.Response.StatusCode = StatusCodes.Status503ServiceUnavailable;
            context.Response.ContentType = "text/html; charset=utf-8";
            context.Response.Headers.CacheControl = "no-store";
            await context.Response.WriteAsync(page);
        });
        await app.RunAsync();
    }
}
