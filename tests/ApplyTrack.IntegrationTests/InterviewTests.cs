using System.Net;
using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Application.Features.Board;
using ApplyTrack.Application.Features.Interviews;
using ApplyTrack.Application.Features.StarStories;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.IntegrationTests;

/// <summary>Interviews, calendar files and STAR stories, on a real database.</summary>
[Collection(ApiCollection.Name)]
public sealed class InterviewTests(ApiFixture api)
{
    private static readonly DateTime Tomorrow = DateTime.UtcNow.Date.AddDays(1).AddHours(9);

    private static AddInterviewRequest New(DateTime start) => new()
    {
        Round = InterviewRound.Technical,
        StartsAtUtc = start,
        Mode = InterviewMode.Online,
        MeetingUrl = "https://meet.example/x"
    };

    private static Task<ApplicationResponse> AddApplicationAsync(HttpClient client) =>
        client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", new CreateApplicationRequest
        {
            Company = "Acme",
            Role = "Developer",
            Status = ApplicationStatus.Applied,
            AppliedOn = new(2026, 1, 10)
        });

    [Fact]
    public async Task Add_move_list_complete_and_delete()
    {
        var client = await api.NewUserAsync();
        var application = await AddApplicationAsync(client);
        var url = $"/api/applications/{application.Id}";

        var later = await client.SendAsync<InterviewResponse>(HttpMethod.Post, $"{url}/interviews", New(Tomorrow.AddDays(1)));
        Assert.Equal(ApplicationStatus.Applied, (await client.ReadAsync<ApplicationResponse>(url)).Status);
        var next = await client.SendAsync<InterviewResponse>(HttpMethod.Post, $"{url}/interviews", New(Tomorrow) with { MoveToInterview = true });
        var old = await client.SendAsync<InterviewResponse>(HttpMethod.Post, $"{url}/interviews", New(Tomorrow.AddDays(-9)));

        var read = await client.ReadAsync<ApplicationResponse>(url);
        Assert.Equal(ApplicationStatus.Interview, read.Status);
        Assert.Equal([later.Id, next.Id, old.Id], read.Interviews.Select(i => i.Id));
        Assert.Equal((Tomorrow, DateTimeKind.Utc), (read.Interviews[1].StartsAtUtc, read.Interviews[1].StartsAtUtc.Kind));

        Assert.Equal([next.Id, later.Id], await Ids("upcoming"));
        Assert.Equal([old.Id], await Ids("past"));
        var board = await client.ReadAsync<List<BoardColumn>>("/api/board");
        Assert.Equal(Tomorrow, board[3].Cards[0].NextInterviewAtUtc);

        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Post, $"/api/interviews/{next.Id}/status", new SetInterviewStatusRequest(InterviewStatus.Completed));
        await client.SendAsync<InterviewResponse>(HttpMethod.Post, $"/api/interviews/{next.Id}/status", new SetInterviewStatusRequest(InterviewStatus.Cancelled));
        var done = await client.SendAsync<InterviewResponse>(HttpMethod.Post, $"/api/interviews/{old.Id}/status", new SetInterviewStatusRequest(InterviewStatus.Completed, "Good"));
        Assert.Equal("Good", done.ResultNotes);
        Assert.Equal([next.Id, old.Id], await Ids("past"));

        var edited = await client.SendAsync<InterviewResponse>(HttpMethod.Put, $"/api/interviews/{old.Id}", New(old.StartsAtUtc) with { Round = InterviewRound.Final });
        Assert.Equal((InterviewRound.Final, InterviewStatus.Completed), (edited.Round, edited.Status));

        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Delete, $"/api/interviews/{old.Id}");
        Assert.Equal([next.Id], await Ids("past"));
        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Delete, url);
        Assert.Empty(await Ids("past"));

        async Task<IEnumerable<Guid>> Ids(string when) =>
            (await client.ReadAsync<List<InterviewResponse>>($"/api/interviews?when={when}")).Select(i => i.Id);
    }

    [Fact]
    public async Task Start_time_must_say_its_time_zone()
    {
        var client = await api.NewUserAsync();
        var url = $"/api/applications/{(await AddApplicationAsync(client)).Id}/interviews";

        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Post, url, new { round = "Final", mode = "Phone", startsAtUtc = "2026-12-23T15:30:00" });
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Post, url, new { round = "Final", mode = "Phone" });
        var local = await client.SendAsync<InterviewResponse>(HttpMethod.Post, url, new { round = "Final", mode = "Phone", startsAtUtc = "2026-12-23T15:30:00+06:00" });
        Assert.Equal(new DateTime(2026, 12, 23, 9, 30, 0), local.StartsAtUtc);
    }

    [Fact]
    public async Task Stories_can_be_added_changed_and_deleted()
    {
        var client = await api.NewUserAsync();
        var story = await client.SendAsync<StarStoryResponse>(HttpMethod.Post, "/api/star-stories", new SaveStarStoryRequest("Slow page", "S", "T", "A", null));
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Post, "/api/star-stories", new SaveStarStoryRequest(" ", null, null, null, null));

        await client.SendAsync<StarStoryResponse>(HttpMethod.Put, $"/api/star-stories/{story.Id}", new SaveStarStoryRequest("Slow page", "S", "T", "A", "Fast"));
        Assert.Equal("Fast", Assert.Single(await client.ReadAsync<List<StarStoryResponse>>("/api/star-stories")).Result);

        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Delete, $"/api/star-stories/{story.Id}");
        Assert.Empty(await client.ReadAsync<List<StarStoryResponse>>("/api/star-stories"));
    }

    [Fact]
    public async Task Another_user_gets_404_and_empty_lists()
    {
        var owner = await api.NewUserAsync();
        var other = await api.NewUserAsync();
        var application = await AddApplicationAsync(owner);
        var interview = await owner.SendAsync<InterviewResponse>(HttpMethod.Post, $"/api/applications/{application.Id}/interviews", New(Tomorrow));
        var story = await owner.SendAsync<StarStoryResponse>(HttpMethod.Post, "/api/star-stories", new SaveStarStoryRequest("Mine", null, null, null, null));

        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"/api/applications/{application.Id}/interviews", New(Tomorrow));
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Put, $"/api/interviews/{interview.Id}", New(Tomorrow));
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"/api/interviews/{interview.Id}/status", new SetInterviewStatusRequest(InterviewStatus.Cancelled));
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Get, $"/api/interviews/{interview.Id}/calendar");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Delete, $"/api/interviews/{interview.Id}");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Put, $"/api/star-stories/{story.Id}", new SaveStarStoryRequest("X", null, null, null, null));
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Delete, $"/api/star-stories/{story.Id}");

        Assert.Empty(await other.ReadAsync<List<InterviewResponse>>("/api/interviews?when=upcoming"));
        Assert.Empty(await other.ReadAsync<List<StarStoryResponse>>("/api/star-stories"));
        await owner.ExpectAsync(HttpStatusCode.OK, HttpMethod.Get, $"/api/interviews/{interview.Id}/calendar");
        Assert.Single(await owner.ReadAsync<List<InterviewResponse>>("/api/interviews?when=upcoming"));
    }
}
