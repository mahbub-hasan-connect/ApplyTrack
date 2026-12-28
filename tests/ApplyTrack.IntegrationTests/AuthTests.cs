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
        Assert.Contains("Passwords must", await response.Content.ReadAsStringAsync(), StringComparison.Ordinal);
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
    public async Task Changing_the_password_needs_the_current_one()
    {
        const string next = "Another-pass-4";
        var client = await api.NewUserAsync();
        var email = (await client.ReadAsync<UserAccount>("/api/auth/me")).Email;
        const string url = "/api/auth/me/password";

        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Put, url, new ChangePasswordRequest("Wrong-pass-1", next));
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Put, url, new ChangePasswordRequest(ApiFixture.Password, "weak"));
        await client.ExpectAsync(HttpStatusCode.OK, HttpMethod.Put, url, new ChangePasswordRequest(ApiFixture.Password, next));

        await client.ExpectAsync(HttpStatusCode.Unauthorized, HttpMethod.Post, "/api/auth/login", new LoginRequest(email, ApiFixture.Password));
        await client.ExpectAsync(HttpStatusCode.OK, HttpMethod.Post, "/api/auth/login", new LoginRequest(email, next));
    }

    [Fact]
    public async Task Changing_the_password_signs_out_every_other_device()
    {
        var here = await api.NewUserAsync();
        var elsewhere = api.CreateClient();
        elsewhere.DefaultRequestHeaders.Authorization = here.DefaultRequestHeaders.Authorization;
        await here.SendAsync<UserAccount>(HttpMethod.Put, "/api/auth/me", new UpdateMeRequest("New Name"));
        await elsewhere.ExpectAsync(HttpStatusCode.OK, HttpMethod.Get, "/api/auth/me");

        var auth = await here.SendAsync<AuthResponse>(HttpMethod.Put, "/api/auth/me/password", new ChangePasswordRequest(ApiFixture.Password, "Another-pass-4"));

        await elsewhere.ExpectAsync(HttpStatusCode.Unauthorized, HttpMethod.Get, "/api/auth/me");
        here.DefaultRequestHeaders.Authorization = new("Bearer", auth.Token);
        Assert.Equal("New Name", (await here.ReadAsync<UserAccount>("/api/auth/me")).FullName);
    }

    [Fact]
    public async Task The_current_password_cannot_be_guessed_there()
    {
        var client = await api.NewUserAsync();
        const string url = "/api/auth/me/password";
        for (var i = 0; i < 5; i++)
        {
            await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Put, url, new ChangePasswordRequest("Wrong-pass-1", "Another-pass-4"));
        }

        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Put, url, new ChangePasswordRequest(ApiFixture.Password, "Another-pass-4"));
    }

    [Fact]
    public async Task A_photo_is_private_and_can_be_replaced_and_removed()
    {
        var client = await api.NewUserAsync();
        const string url = "/api/auth/me/photo";
        byte[] png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3];
        byte[] jpg = [0xFF, 0xD8, 0xFF, 1, 2, 3];

        await client.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Get, url);
        var first = await PutPhotoAsync(client, png);
        var second = await PutPhotoAsync(client, jpg);
        Assert.NotNull(first.PhotoId);
        Assert.NotEqual(first.PhotoId, second.PhotoId);

        var photo = await client.GetAsync(url);
        Assert.Equal("image/jpeg", photo.Content.Headers.ContentType!.MediaType);
        Assert.Equal(jpg, await photo.Content.ReadAsByteArrayAsync());
        await (await api.NewUserAsync()).ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Get, url);
        await api.CreateClient().ExpectAsync(HttpStatusCode.Unauthorized, HttpMethod.Get, url);

        Assert.Null((await client.SendAsync<UserAccount>(HttpMethod.Delete, url)).PhotoId);
        await client.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Get, url);
    }

    [Fact]
    public async Task Only_a_real_picture_of_two_megabytes_at_most_is_accepted()
    {
        var client = await api.NewUserAsync();
        var tooLarge = new byte[AuthService.PhotoMaxBytes + 1];
        new byte[] { 0xFF, 0xD8, 0xFF }.CopyTo(tooLarge, 0);

        foreach (var content in new[] { "<svg onload=alert(1)>"u8.ToArray(), [], tooLarge })
        {
            Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsync("/api/auth/me/photo", Picture(content))).StatusCode);
        }

        Assert.Null((await client.ReadAsync<UserAccount>("/api/auth/me")).PhotoId);
    }

    private static ByteArrayContent Picture(byte[] content) => new(content) { Headers = { ContentType = new("image/png") } };

    private static async Task<UserAccount> PutPhotoAsync(HttpClient client, byte[] content)
    {
        var response = await client.PutAsync("/api/auth/me/photo", Picture(content));
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<UserAccount>(ApiFixture.Json))!;
    }

    [Fact]
    public async Task No_token_gives_401_and_status_needs_none()
    {
        var client = api.CreateClient();

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/status")).StatusCode);
    }
}
