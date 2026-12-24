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
    }
}
