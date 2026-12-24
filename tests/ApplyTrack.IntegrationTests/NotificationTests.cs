using System.Net;
using ApplyTrack.Application.Common;
using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Application.Features.Calendar;
using ApplyTrack.Application.Features.Notifications;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.IntegrationTests;

/// <summary>Notifications, reminder settings and the calendar, on a real database.</summary>
[Collection(ApiCollection.Name)]
public sealed class NotificationTests(ApiFixture api)
{
    private const string Notifications = "/api/notifications";
    private const string Settings = "/api/reminder-settings";

    private static readonly DateOnly Today = LocalTime.Today(TimeProvider.System);

    /// <summary>Two reminders: a deadline of today, and a job without an answer.</summary>
    private static async Task AddJobsAsync(HttpClient client)
    {
        await client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications",
            new CreateApplicationRequest { Company = "Acme", Role = "Developer", DeadlineOn = Today });
        await client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications",
            new CreateApplicationRequest { Company = "Beta", Role = "Developer", Status = ApplicationStatus.Applied, AppliedOn = Today.AddDays(-20) });
    }

    [Fact]
    public async Task Reading_is_remembered_and_stays_private()
    {
        var client = await api.NewUserAsync();
        var other = await api.NewUserAsync();
        await AddJobsAsync(client);

        var list = await client.ReadAsync<List<NotificationResponse>>(Notifications);
        Assert.Equal([NotificationKind.Deadline, NotificationKind.NoAnswer], list.Select(n => n.Kind).Order());
        Assert.All(list, n => Assert.False(n.IsRead));
        Assert.Empty(await other.ReadAsync<List<NotificationResponse>>(Notifications));

        // Someone else's key changes nothing. The same key twice, or an unknown one, is no problem.
        await other.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Post, $"{Notifications}/read", new MarkReadRequest([list[1].Key]));
        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Post, $"{Notifications}/read", new MarkReadRequest([list[0].Key, list[0].Key, "unknown"]));
        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Post, $"{Notifications}/read", new MarkReadRequest([list[0].Key]));

        Assert.Equal([true, false], (await client.ReadAsync<List<NotificationResponse>>(Notifications)).Select(n => n.IsRead));
    }

    [Fact]
    public async Task Settings_start_on_and_decide_what_is_shown()
    {
        var client = await api.NewUserAsync();
        await AddJobsAsync(client);
        var settings = await client.ReadAsync<ReminderSettingsDto>(Settings);
        Assert.Equal(new ReminderSettingsDto(true, true, 5, true, 5, true, true), settings);

        var changed = settings with { Deadlines = false, OfferDays = 3 };
        Assert.Equal(changed, await client.SendAsync<ReminderSettingsDto>(HttpMethod.Put, Settings, changed));
        Assert.Equal(changed, await client.ReadAsync<ReminderSettingsDto>(Settings));
        Assert.Equal(NotificationKind.NoAnswer, Assert.Single(await client.ReadAsync<List<NotificationResponse>>(Notifications)).Kind);

        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Put, Settings, changed with { DeadlineDays = 40 });
        Assert.Equal(settings, await (await api.NewUserAsync()).ReadAsync<ReminderSettingsDto>(Settings));
    }

    [Fact]
    public async Task The_calendar_shows_only_my_own_dates()
    {
        var client = await api.NewUserAsync();
        await AddJobsAsync(client);

        var entry = Assert.Single(await client.ReadAsync<List<CalendarEntry>>("/api/calendar"));
        Assert.Equal((CalendarKind.Deadline, "Acme", Today, false), (entry.Kind, entry.Company, entry.On, entry.IsDone));
        Assert.Empty(await (await api.NewUserAsync()).ReadAsync<List<CalendarEntry>>("/api/calendar"));
        await api.CreateClient().ExpectAsync(HttpStatusCode.Unauthorized, HttpMethod.Get, "/api/calendar");
    }
}
