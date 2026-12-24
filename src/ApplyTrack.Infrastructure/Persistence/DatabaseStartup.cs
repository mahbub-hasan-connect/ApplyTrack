using System.Data.Common;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace ApplyTrack.Infrastructure.Persistence;

/// <summary>Checks the connection string and brings the database up to date when the app starts.</summary>
public static class DatabaseStartup
{
    private const int DatabaseCannotBeOpened = 4060;
    private const int Attempts = 3;
    private const int MaxLogText = 1500;

    /// <summary>Checks the form of the connection string without connecting.</summary>
    /// <param name="connectionString">The connection string from the settings.</param>
    /// <returns>What is wrong, or null when it looks right. Never holds a part of the value.</returns>
    public static string? FindProblem(string? connectionString)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            return "is missing.";
        }

        try
        {
            var parts = new SqlConnectionStringBuilder(connectionString);
            return string.IsNullOrWhiteSpace(parts.DataSource) ? "names no server."
                : string.IsNullOrWhiteSpace(parts.InitialCatalog) ? "names no database."
                : null;
        }
        catch (Exception ex) when (ex is ArgumentException or FormatException or KeyNotFoundException)
        {
            // The text of the exception can repeat a part of the value, so it is not used.
            return "is not a valid SQL Server connection string. Paste the whole value, without quotes around it.";
        }
    }

    /// <summary>Connects to the database and creates or updates its tables.</summary>
    /// <param name="connectionString">The connection string from the settings.</param>
    /// <returns>What went wrong, safe to show on a page, or null when the database is ready.</returns>
    public static async Task<string?> PrepareAsync(string connectionString)
    {
        try
        {
            await ConnectAsync(connectionString);
            var options = new DbContextOptionsBuilder<AppDbContext>()
                .UseSqlServer(connectionString, sql => sql.EnableRetryOnFailure())
                .Options;
            await using var context = new AppDbContext(options, TimeProvider.System);
            await context.Database.MigrateAsync();
            return null;
        }
        catch (Exception ex)
        {
            // The app has no logger yet, so this goes to the start log of the host. It is kept short on purpose:
            // IIS holds back a program that writes more than 4 KB before it has started.
            var cause = ex.GetBaseException();
            var text = $"The database could not be prepared. {ex.GetType().Name}: {ex.Message} Cause: {cause.GetType().Name}: {cause.Message}";
            await Console.Error.WriteLineAsync(text.Length > MaxLogText ? text[..MaxLogText] : text);
            return Describe(ex);
        }
    }

    // Tried here first, because the retries of EF Core can take longer than a web host waits for the app to start.
    private static async Task ConnectAsync(string connectionString)
    {
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                await using var connection = new SqlConnection(connectionString);
                await connection.OpenAsync();
                return;
            }
            catch (SqlException ex) when (ex.Number == DatabaseCannotBeOpened)
            {
                return; // It may not exist yet. The migration then creates it.
            }
            catch (SqlException ex) when (attempt < Attempts && ex.IsTransient)
            {
                await Task.Delay(TimeSpan.FromSeconds(2));
            }
        }
    }

    private static string Describe(Exception error)
    {
        for (var ex = error; ex is not null; ex = ex.InnerException)
        {
            if (ex is SqlException sql)
            {
                return sql.Number switch
                {
                    18456 or 233 => "The database refused the login. Check the user name and the password in ConnectionStrings__Default.",
                    DatabaseCannotBeOpened => "The login works, but it cannot open the database. Check the database name in ConnectionStrings__Default.",
                    262 or 229 => "The database user may not create the tables. It needs the right to change the database.",
                    -2146893019 => "The certificate of the database server is not trusted. Add TrustServerCertificate=True to ConnectionStrings__Default.",
                    -2 or -1 or 0 or 2 or 53 or 258 or 10060 or 10061 or 11001 =>
                        "The database server does not answer. Check the server name in ConnectionStrings__Default. On a shared host, use the connection string for local access.",
                    _ => $"The database answered with SQL error {sql.Number}."
                };
            }
        }

        return $"The database could not be prepared ({(error is DbException ? "database error" : error.GetType().Name)}).";
    }
}
