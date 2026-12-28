using System.Net;
using System.Net.Http.Json;
using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Application.Features.Auth;
using ApplyTrack.Application.Features.CvVersions;
using ApplyTrack.Application.Features.Notifications;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.IntegrationTests;

/// <summary>Two tabs, two devices or two quick clicks: no change is lost in silence, and nothing ends in a server error.</summary>
[Collection(ApiCollection.Name)]
public sealed class ConflictTests(ApiFixture api)
{
    private const int AtOnce = 6;

    private static readonly CreateApplicationRequest Applied = new()
    {
        Company = "Acme",
        Role = "Developer",
        Status = ApplicationStatus.Applied,
        AppliedOn = new(2026, 1, 10)
    };

    [Fact]
    public async Task An_edit_that_started_before_another_change_is_not_saved()
    {
        var client = await api.NewUserAsync();
        var opened = await client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", Applied);
        var url = $"/api/applications/{opened.Id}";
        UpdateApplicationRequest Edit(string notes, DateTime? openedAt) =>
            new() { Company = "Acme", Role = "Developer", AppliedOn = opened.AppliedOn, Notes = notes, UpdatedAtUtc = openedAt };

        var first = await client.SendAsync<ApplicationResponse>(HttpMethod.Put, url, Edit("first tab", opened.UpdatedAtUtc));
        await client.ExpectAsync(HttpStatusCode.Conflict, HttpMethod.Put, url, Edit("second tab", opened.UpdatedAtUtc));
        Assert.Equal("first tab", (await client.ReadAsync<ApplicationResponse>(url)).Notes);

        // The first tab goes on, and the second one can still choose to win.
        await client.SendAsync<ApplicationResponse>(HttpMethod.Put, url, Edit("first tab again", first.UpdatedAtUtc));
        await client.SendAsync<ApplicationResponse>(HttpMethod.Put, url, Edit("second tab anyway", null));
        Assert.Equal("second tab anyway", (await client.ReadAsync<ApplicationResponse>(url)).Notes);
    }

    [Fact]
    public async Task Moves_at_the_same_moment_leave_one_clean_timeline()
    {
        var client = await api.NewUserAsync();
        var application = await client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", Applied);
        var url = $"/api/applications/{application.Id}";

        // A move that comes in after the first one is saved is refused by the rules: it is already Interview.
        await SendTogetherAsync(() => client.PostAsJsonAsync($"{url}/status", new ChangeStatusRequest(ApplicationStatus.Interview), ApiFixture.Json), HttpStatusCode.BadRequest);

        Assert.Equal(2, (await client.ReadAsync<ApplicationResponse>(url)).Timeline.Count);
    }

    [Fact]
    public async Task The_same_CV_name_at_the_same_moment_is_added_once()
    {
        var client = await api.NewUserAsync();

        await SendTogetherAsync(() => client.PostAsJsonAsync("/api/cv-versions", new SaveCvVersionRequest("Backend CV", null)), HttpStatusCode.BadRequest);

        Assert.Single(await client.ReadAsync<List<CvVersionResponse>>("/api/cv-versions"));
    }

    [Fact]
    public async Task The_same_email_at_the_same_moment_gets_one_account()
    {
        var client = api.CreateClient();
        var request = new SignUpRequest("Someone", ApiFixture.NewEmail(), ApiFixture.Password);

        var answers = await Task.WhenAll(Enumerable.Range(0, AtOnce).Select(_ => client.PostAsJsonAsync("/api/auth/signup", request)));

        Assert.Single(answers, a => a.StatusCode == HttpStatusCode.OK);
        foreach (var refused in answers.Where(a => a.StatusCode != HttpStatusCode.OK))
        {
            Assert.Equal(HttpStatusCode.BadRequest, refused.StatusCode);
            Assert.Contains("already registered", await refused.Content.ReadAsStringAsync(), StringComparison.Ordinal);
        }
    }

    [Fact]
    public async Task Reminder_switches_pressed_quickly_never_end_in_a_server_error()
    {
        var client = await api.NewUserAsync();
        var settings = await client.ReadAsync<ReminderSettingsDto>("/api/reminder-settings");

        var answers = await Task.WhenAll(Enumerable.Range(0, AtOnce).Select(_ => client.PutAsJsonAsync("/api/reminder-settings", settings)));

        Assert.All(answers, a => Assert.True(a.StatusCode is HttpStatusCode.OK or HttpStatusCode.Conflict, $"It gave {(int)a.StatusCode}."));
        Assert.Contains(answers, a => a.StatusCode == HttpStatusCode.OK);
    }

    /// <summary>Sends the same request several times at once. One works; the others get 409, or the rule that applies afterwards.</summary>
    private static async Task SendTogetherAsync(Func<Task<HttpResponseMessage>> send, HttpStatusCode afterwards)
    {
        var answers = await Task.WhenAll(Enumerable.Range(0, AtOnce).Select(_ => send()));

        Assert.Single(answers, a => a.IsSuccessStatusCode);
        Assert.All(answers.Where(a => !a.IsSuccessStatusCode), a => Assert.True(
            a.StatusCode == HttpStatusCode.Conflict || a.StatusCode == afterwards, $"It gave {(int)a.StatusCode}."));
    }
}
