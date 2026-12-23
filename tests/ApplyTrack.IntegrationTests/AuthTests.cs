using System.Net;
using System.Net.Http.Json;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Application.Features.Auth;

namespace ApplyTrack.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class AuthTests(ApiFixture api)
{
    [Fact]
    public async Task Sign_up_then_log_in_then_read_my_details()
    {
        var client = api.CreateClient();
        var email = ApiFixture.NewEmail();

        var signUp = await client.PostAsJsonAsync("/api/auth/signup", new SignUpRequest(" Rafi Ahmed ", email, ApiFixture.Password));
        Assert.Equal(HttpStatusCode.OK, signUp.StatusCode);

        var login = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(email.ToUpperInvariant(), ApiFixture.Password));
        var auth = await login.Content.ReadFromJsonAsync<AuthResponse>(ApiFixture.Json);
        Assert.Equal("Rafi Ahmed", auth!.User.FullName);
        Assert.InRange(auth.ExpiresAtUtc, DateTime.UtcNow.AddDays(6.9), DateTime.UtcNow.AddDays(7.1));

        client.DefaultRequestHeaders.Authorization = new("Bearer", auth.Token);
        var me = await client.GetFromJsonAsync<UserAccount>("/api/auth/me", ApiFixture.Json);
        Assert.Equal(email, me!.Email);
    }

    [Fact]
    public async Task Changing_my_name_is_remembered()
    {
        var client = await api.NewUserAsync();

        await client.PutAsJsonAsync("/api/auth/me", new UpdateMeRequest("New Name"));

        var me = await client.GetFromJsonAsync<UserAccount>("/api/auth/me", ApiFixture.Json);
        Assert.Equal("New Name", me!.FullName);
    }

    [Fact]
    public async Task Same_email_twice_is_refused()
    {
        var client = api.CreateClient();
        var request = new SignUpRequest("Someone", ApiFixture.NewEmail(), ApiFixture.Password);
        await client.PostAsJsonAsync("/api/auth/signup", request);

        var second = await client.PostAsJsonAsync("/api/auth/signup", request with { Email = request.Email.ToUpperInvariant() });

        Assert.Equal(HttpStatusCode.BadRequest, second.StatusCode);
        var body = await second.Content.ReadAsStringAsync();
        Assert.Contains("This email is already registered.", body);
    }

    [Theory]
    [InlineData("short1A")]
    [InlineData("nouppercase1")]
    [InlineData("NOLOWERCASE1")]
    [InlineData("NoDigitsHere")]
    public async Task Weak_password_is_refused(string password)
    {
        var response = await api.CreateClient().PostAsJsonAsync(
            "/api/auth/signup", new SignUpRequest("Someone", ApiFixture.NewEmail(), password));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Wrong_password_and_unknown_email_give_the_same_401()
    {
        var client = api.CreateClient();
        var email = ApiFixture.NewEmail();
        await client.PostAsJsonAsync("/api/auth/signup", new SignUpRequest("Someone", email, ApiFixture.Password));

        foreach (var request in new[] { new LoginRequest(email, "Wrong-pass-1"), new LoginRequest(ApiFixture.NewEmail(), "Wrong-pass-1") })
        {
            var response = await client.PostAsJsonAsync("/api/auth/login", request);
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
            Assert.Contains("Invalid email or password.", await response.Content.ReadAsStringAsync());
        }
    }

    [Fact]
    public async Task Five_wrong_passwords_lock_the_account()
    {
        var client = api.CreateClient();
        var email = ApiFixture.NewEmail();
        await client.PostAsJsonAsync("/api/auth/signup", new SignUpRequest("Someone", email, ApiFixture.Password));
        for (var i = 0; i < 5; i++)
        {
            await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(email, "Wrong-pass-1"));
        }

        var response = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(email, ApiFixture.Password));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task No_token_gives_401_and_status_needs_none()
    {
        var client = api.CreateClient();

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/status")).StatusCode);
    }
}
