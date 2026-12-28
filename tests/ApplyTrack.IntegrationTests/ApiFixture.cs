using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using ApplyTrack.Application.Features.Auth;
using ApplyTrack.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ApplyTrack.IntegrationTests;

/// <summary>
/// Starts the API once for all tests, on a fresh test database that is dropped at the end.
/// </summary>
public sealed class ApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string Password = "Test-pass-123";

    /// <summary>Same JSON settings as the API: camelCase and enums as text.</summary>
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    /// <summary>The key that signs the tokens of this run, so a test can make a token of its own.</summary>
    public static readonly string JwtKey = $"{Guid.NewGuid():N}{Guid.NewGuid():N}";

    private static readonly string ConnectionString = ReadConnectionString();

    public async Task InitializeAsync()
    {
        using var scope = Services.CreateScope();
        var database = scope.ServiceProvider.GetRequiredService<AppDbContext>().Database;
        await database.EnsureDeletedAsync();
        await database.MigrateAsync();
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        using (var scope = Services.CreateScope())
        {
            await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.EnsureDeletedAsync();
        }

        await base.DisposeAsync();
    }

    /// <summary>Signs up a new person and returns a client that sends their token.</summary>
    public async Task<HttpClient> NewUserAsync(string fullName = "Test User")
    {
        var client = CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/signup", new SignUpRequest(fullName, NewEmail(), Password));
        response.EnsureSuccessStatusCode();
        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>(Json);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth!.Token);
        return client;
    }

    public static string NewEmail() => $"user-{Guid.NewGuid():N}@example.test";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // "Testing" (not Development), so the developer's own User Secrets are never read.
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Default", ConnectionString);
        builder.UseSetting("RequireHttps", "false");
        builder.UseSetting("RateLimits:SignInPerMinute", "1000");
        builder.UseSetting("RateLimits:SignUpPerHour", "1000");
        builder.UseSetting("Jwt:Key", JwtKey);
        builder.UseSetting("Logging:LogLevel:Default", "Warning");

        // Passwords are hashed slowly on purpose. Nearly every test signs somebody up, and none of them is about that speed.
        builder.ConfigureTestServices(services => services.Configure<PasswordHasherOptions>(options => options.IterationCount = 1));
    }

    private static string ReadConnectionString()
    {
        var value = Environment.GetEnvironmentVariable("APPLYTRACK_TEST_DB")
            ?? "Server=.;Database=ApplyTrackTestDb;Trusted_Connection=True;TrustServerCertificate=True";

        // The tests drop this database, so refuse anything that is not clearly a test database.
        var name = new SqlConnectionStringBuilder(value).InitialCatalog;
        return name.EndsWith("TestDb", StringComparison.Ordinal)
            ? value
            : throw new InvalidOperationException($"The test database name must end in 'TestDb', but it is '{name}'.");
    }
}

/// <summary>All integration tests share one API and one database, and run one after another.</summary>
[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<ApiFixture>
{
    public const string Name = "api";
}
