using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Application.Features.Dashboard;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.IntegrationTests;

/// <summary>Dashboard and insights, on a real database.</summary>
[Collection(ApiCollection.Name)]
public sealed class DashboardTests(ApiFixture api)
{
    [Fact]
    public async Task Counts_only_the_users_own_applications()
    {
        var owner = await api.NewUserAsync();
        var other = await api.NewUserAsync();
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(6));
        var application = await owner.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", new CreateApplicationRequest
        {
            Company = "Acme",
            Role = "Developer",
            Source = JobSource.Bdjobs,
            Status = ApplicationStatus.Applied,
            AppliedOn = today,
            FollowUpOn = today
        });
        await owner.SendAsync<ApplicationResponse>(HttpMethod.Post, $"/api/applications/{application.Id}/status", new ChangeStatusRequest(ApplicationStatus.Interview));

        var dashboard = await owner.ReadAsync<DashboardResponse>("/api/dashboard");
        Assert.Equal((1, 1, 1, 100m), (dashboard.Total, dashboard.Active, dashboard.Metrics.Submitted, dashboard.Metrics.ResponseRate));
        Assert.Equal((7, 8, 1), (dashboard.Statuses.Count, dashboard.Weeks.Count, dashboard.Weeks[^1].Applied));
        Assert.Equal((ToDoKind.FollowUp, "Follow up with Acme"), (dashboard.ToDo.Today[0].Kind, dashboard.ToDo.Today[0].Title));

        var insights = await owner.ReadAsync<InsightsResponse>("/api/insights");
        Assert.Equal((JobSource.Bdjobs, 1), (Assert.Single(insights.Sources).Source, insights.Overall.Interviewed));

        Assert.Equal((1, 0, 0, 0), (insights.Total, insights.RejectedAfterInterview, insights.Waiting.Count, insights.UsualDaysToAnswer));
        Assert.Equal((1, 1, 1, 1), (insights.Weeks[^1].Added, insights.Weeks[^1].Applied, insights.Weeks[^1].Answered, insights.Weeks[^1].Interviewed));

        var empty = await other.ReadAsync<DashboardResponse>("/api/dashboard");
        Assert.Equal((0, null), (empty.Total, empty.Metrics.ResponseRate));
        Assert.Empty(empty.ToDo.Today);
        Assert.Empty((await other.ReadAsync<InsightsResponse>("/api/insights")).Sources);
    }
}
