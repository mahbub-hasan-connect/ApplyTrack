using System.Net;
using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Application.Features.FollowUps;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.IntegrationTests;

/// <summary>Follow-ups, on a real database.</summary>
[Collection(ApiCollection.Name)]
public sealed class FollowUpTests(ApiFixture api)
{
    private static readonly DateOnly Day = new(2026, 1, 17);

    private static Task<ApplicationResponse> AddApplicationAsync(HttpClient client, DateOnly? followUpOn = null) =>
        client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", new CreateApplicationRequest
        {
            Company = "Acme",
            Role = "Developer",
            Status = ApplicationStatus.Applied,
            AppliedOn = new(2026, 1, 10),
            FollowUpOn = followUpOn
        });

    [Fact]
    public async Task Reminder_is_created_only_when_asked()
    {
        var client = await api.NewUserAsync();
        Assert.Empty((await AddApplicationAsync(client)).FollowUps);
        Assert.Equal("Follow up with Acme", Assert.Single((await AddApplicationAsync(client, Day)).FollowUps).Title);

        var saved = await client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", new CreateApplicationRequest { Company = "Beta", Role = "Developer" });
        var moved = await client.SendAsync<ApplicationResponse>(HttpMethod.Post, $"/api/applications/{saved.Id}/status",
            new ChangeStatusRequest(ApplicationStatus.Applied, FollowUpOn: Day));
        Assert.Equal(("Follow up with Beta", Day), (moved.FollowUps[0].Title, moved.FollowUps[0].DueOn));
    }

    [Fact]
    public async Task Add_edit_finish_reopen_and_delete()
    {
        var client = await api.NewUserAsync();
        var application = await AddApplicationAsync(client);
        var followUp = await client.SendAsync<FollowUpResponse>(HttpMethod.Post, $"/api/applications/{application.Id}/follow-ups", new SaveFollowUpRequest("Call", Day));
        var url = $"/api/follow-ups/{followUp.Id}";

        Assert.Equal("Email", (await client.SendAsync<FollowUpResponse>(HttpMethod.Put, url, new SaveFollowUpRequest("Email", Day))).Title);
        Assert.NotNull((await client.SendAsync<FollowUpResponse>(HttpMethod.Post, $"{url}/done")).DoneAtUtc);
        Assert.Null((await client.SendAsync<FollowUpResponse>(HttpMethod.Post, $"{url}/reopen")).DoneAtUtc);
        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Delete, url);
        Assert.Empty((await client.ReadAsync<ApplicationResponse>($"/api/applications/{application.Id}")).FollowUps);
    }

    [Fact]
    public async Task Another_user_gets_404()
    {
        var owner = await api.NewUserAsync();
        var other = await api.NewUserAsync();
        var application = await AddApplicationAsync(owner, Day);
        var url = $"/api/follow-ups/{application.FollowUps[0].Id}";

        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"/api/applications/{application.Id}/follow-ups", new SaveFollowUpRequest("X", Day));
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Put, url, new SaveFollowUpRequest("X", Day));
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"{url}/done");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"{url}/reopen");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Delete, url);
        Assert.Null((await owner.ReadAsync<ApplicationResponse>($"/api/applications/{application.Id}")).FollowUps[0].DoneAtUtc);
    }
}
