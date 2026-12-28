using ApplyTrack.Api.Extensions;
using Microsoft.Extensions.Configuration;

namespace ApplyTrack.IntegrationTests;

/// <summary>Which wrong server settings are found before the app starts. Needs no database.</summary>
public sealed class StartupProblemsTests
{
    private const string Database = "ConnectionStrings:Default";
    private const string Key = "Jwt:Key";

    private static IReadOnlyList<string> Find(string? setting = null, string? value = null)
    {
        var settings = new Dictionary<string, string?> { [Database] = "Server=db;Database=ApplyTrack", [Key] = new string('k', 32) };
        if (setting is not null)
        {
            settings[setting] = value;
        }

        return StartupProblems.Find(new ConfigurationBuilder().AddInMemoryCollection(settings).Build());
    }

    [Fact]
    public void Good_settings_have_no_problem() => Assert.Empty(Find());

    [Theory]
    [InlineData(Database, null, "ConnectionStrings__Default is missing.")]
    [InlineData(Database, "Database=ApplyTrack", "ConnectionStrings__Default names no server.")]
    [InlineData(Database, "Server=db", "ConnectionStrings__Default names no database.")]
    [InlineData(Key, null, "Jwt__Key is missing.")]
    [InlineData(Key, "1234567890123456789012345678901", "Jwt__Key is shorter than 32 characters.")]
    [InlineData("Database:MigrateOnStart", "yes", "Database__MigrateOnStart must be true or false.")]
    [InlineData("RequireHttps", "1", "RequireHttps must be true or false.")]
    public void A_wrong_setting_is_named(string setting, string? value, string expected) =>
        Assert.Equal(expected, Assert.Single(Find(setting, value)));
}
