using System.Net;
using System.Net.Http.Json;
using ApplyTrack.Application.Features.Auth;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace ApplyTrack.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class PublicSiteTests(ApiFixture api)
{
    [Fact]
    public async Task Too_many_sign_in_attempts_are_refused()
    {
        await using var limited = api.WithWebHostBuilder(builder => builder.UseSetting("RateLimits:SignInPerMinute", "3"));
        var client = limited.CreateClient();
        var wrong = new LoginRequest(ApiFixture.NewEmail(), ApiFixture.Password);

        for (var i = 0; i < 3; i++)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync("/api/auth/login", wrong)).StatusCode);
        }

        var refused = await client.PostAsJsonAsync("/api/auth/login", wrong);
        Assert.Equal(HttpStatusCode.TooManyRequests, refused.StatusCode);
        Assert.InRange(refused.Headers.RetryAfter!.Delta!.Value.TotalSeconds, 1, 60);
        Assert.Contains("Too many attempts", await refused.Content.ReadAsStringAsync(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task Too_many_new_accounts_are_refused()
    {
        await using var limited = api.WithWebHostBuilder(builder => builder.UseSetting("RateLimits:SignUpPerHour", "1"));
        var client = limited.CreateClient();
        SignUpRequest New() => new("Rafi Ahmed", ApiFixture.NewEmail(), ApiFixture.Password);

        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/auth/signup", New())).StatusCode);
        Assert.Equal(HttpStatusCode.TooManyRequests, (await client.PostAsJsonAsync("/api/auth/signup", New())).StatusCode);
    }

    [Fact]
    public async Task Http_is_sent_to_https_when_required()
    {
        await using var secure = api.WithWebHostBuilder(builder => builder.UseSetting("RequireHttps", "true"));
        var client = secure.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

        var response = await client.GetAsync("/api/status");

        Assert.Equal(HttpStatusCode.TemporaryRedirect, response.StatusCode);
        Assert.Equal("https", response.Headers.Location!.Scheme);
    }

    [Fact]
    public async Task Unknown_api_address_is_404_and_answers_carry_the_security_headers()
    {
        var response = await api.CreateClient().GetAsync("/api/nothing-here");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("nosniff", Assert.Single(response.Headers.GetValues("X-Content-Type-Options")));
        Assert.Equal("DENY", Assert.Single(response.Headers.GetValues("X-Frame-Options")));
        Assert.Contains("frame-ancestors 'none'", Assert.Single(response.Headers.GetValues("Content-Security-Policy")), StringComparison.Ordinal);
    }

    [Fact]
    public async Task The_description_of_the_api_is_not_public() =>
        Assert.NotEqual(HttpStatusCode.OK, (await api.CreateClient().GetAsync("/openapi/v1.json")).StatusCode);

    [Fact]
    public async Task The_website_opens_at_every_page_address_and_only_its_versioned_files_are_kept()
    {
        var folder = Directory.CreateTempSubdirectory("applytrack-test-");
        try
        {
            Directory.CreateDirectory(Path.Combine(folder.FullName, "assets"));
            await File.WriteAllTextAsync(Path.Combine(folder.FullName, "index.html"), "the website");
            await File.WriteAllTextAsync(Path.Combine(folder.FullName, "assets", "app-1.js"), "code");
            await using var site = api.WithWebHostBuilder(builder => builder.UseWebRoot(folder.FullName));
            var client = site.CreateClient();

            foreach (var url in new[] { "/index.html", "/applications/123", "/signin" })
            {
                var page = await client.GetAsync(url);
                Assert.Equal("the website", await page.Content.ReadAsStringAsync());
                Assert.True(page.Headers.CacheControl!.NoCache, url);
            }

            var file = await client.GetAsync("/assets/app-1.js");
            Assert.Equal(TimeSpan.FromDays(365), file.Headers.CacheControl!.MaxAge);

            // After an update, an old page asks for files that are gone. It must not get a web page as code.
            Assert.False((await client.GetAsync("/assets/app-0.js")).IsSuccessStatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/api/nothing-here")).StatusCode);
        }
        finally
        {
            folder.Delete(recursive: true);
        }
    }

    [Fact]
    public async Task A_wrong_setting_is_named_on_a_page_without_its_value()
    {
        await using var broken = api.WithWebHostBuilder(builder => builder
            .UseSetting("Jwt:Key", "short-secret")
            .UseSetting("ConnectionStrings:Default", "\"Server=db;Password=hidden-word\""));

        var response = await broken.CreateClient().GetAsync("/");
        var page = await response.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Contains("Jwt__Key is shorter than 32 characters.", page, StringComparison.Ordinal);
        Assert.Contains("ConnectionStrings__Default is not a valid", page, StringComparison.Ordinal);
        Assert.DoesNotContain("short-secret", page, StringComparison.Ordinal);
        Assert.DoesNotContain("hidden-word", page, StringComparison.Ordinal);
    }
}
