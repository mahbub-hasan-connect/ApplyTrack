using System.Net;
using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Application.Features.FollowUps;
using ApplyTrack.Application.Features.Interviews;
using ApplyTrack.Application.Features.Offers;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;
using ApplyTrack.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ApplyTrack.IntegrationTests;

/// <summary>What a delete leaves behind in the tables, and how the app prepares its database on a server.</summary>
[Collection(ApiCollection.Name)]
public sealed class DatabaseTests(ApiFixture api)
{
    [Fact]
    public async Task Deleting_an_application_leaves_none_of_its_rows()
    {
        var client = await api.NewUserAsync();
        var application = await client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications",
            new CreateApplicationRequest { Company = "Acme", Role = "Developer", Status = ApplicationStatus.Offer, AppliedOn = new(2026, 1, 10) });
        var url = $"/api/applications/{application.Id}";
        await client.SendAsync<InterviewResponse>(HttpMethod.Post, $"{url}/interviews", new AddInterviewRequest { StartsAtUtc = new DateTime(2026, 1, 12, 9, 0, 0, DateTimeKind.Utc) });
        await client.SendAsync<FollowUpResponse>(HttpMethod.Post, $"{url}/follow-ups", new SaveFollowUpRequest("Call", new(2026, 1, 17)));
        await client.SendAsync<OfferResponse>(HttpMethod.Put, $"{url}/offer", new OfferDetails { MonthlySalary = 65_000 });
        Assert.Equal((1, 1, 1, 1), await CountRowsAsync());

        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Delete, url);

        Assert.Equal((0, 0, 0, 0), await CountRowsAsync());

        async Task<(int Changes, int Interviews, int FollowUps, int Offers)> CountRowsAsync()
        {
            using var scope = api.Services.CreateScope();
            var database = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            return (
                await database.Set<StatusChange>().CountAsync(c => c.JobApplicationId == application.Id),
                await database.Interviews.CountAsync(i => i.JobApplicationId == application.Id),
                await database.FollowUps.CountAsync(f => f.JobApplicationId == application.Id),
                await database.Set<Offer>().CountAsync(o => o.JobApplicationId == application.Id));
        }
    }

    [Fact]
    public async Task The_app_can_prepare_its_own_database_when_it_starts()
    {
        await using var server = api.WithWebHostBuilder(builder => builder.UseSetting("Database:MigrateOnStart", "true"));

        await server.CreateClient().ExpectAsync(HttpStatusCode.OK, HttpMethod.Get, "/api/status");
    }

    [Fact]
    public async Task A_database_that_does_not_answer_is_explained_without_the_password()
    {
        var problem = await DatabaseStartup.PrepareAsync("Server=tcp:127.0.0.1,1;Database=Nothing;User Id=someone;Password=hidden-word;Connect Timeout=1");

        Assert.StartsWith("The database server does not answer.", problem, StringComparison.Ordinal);
        Assert.DoesNotContain("hidden-word", problem, StringComparison.Ordinal);
    }
}
