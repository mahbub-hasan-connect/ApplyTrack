using System.Net;
using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Application.Features.Offers;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.IntegrationTests;

/// <summary>Offers, on a real database.</summary>
[Collection(ApiCollection.Name)]
public sealed class OfferTests(ApiFixture api)
{
    private static readonly OfferDetails Details = new() { MonthlySalary = 65_000, YearlyBonus = 130_000, DecideBy = new(2026, 12, 30), HasPaidLeave = true };

    private static async Task<string> AddApplicationAsync(HttpClient client, string company = "Acme")
    {
        var application = await client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", new CreateApplicationRequest
        {
            Company = company,
            Role = "Developer",
            Status = ApplicationStatus.Offer,
            AppliedOn = new(2026, 1, 10)
        });
        return $"/api/applications/{application.Id}";
    }

    [Fact]
    public async Task Add_replace_list_and_delete()
    {
        var client = await api.NewUserAsync();
        var url = await AddApplicationAsync(client);
        var secondUrl = await AddApplicationAsync(client, "Second");

        await client.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Delete, $"{url}/offer");
        await client.SendAsync<OfferResponse>(HttpMethod.Put, $"{url}/offer", Details);
        await client.SendAsync<OfferResponse>(HttpMethod.Put, $"{secondUrl}/offer", Details with { DecideBy = new(2026, 12, 25) });
        await client.SendAsync<OfferResponse>(HttpMethod.Put, $"{url}/offer", Details with { MonthlySalary = 70_000 });

        var offers = await client.ReadAsync<List<OfferResponse>>("/api/offers");
        Assert.Equal(["Second", "Acme"], offers.Select(o => o.Company));
        Assert.Equal((970_000, true, false), (offers[1].YearlyTotal, offers[1].HasPaidLeave, offers[1].HasLunch));
        Assert.Equal(970_000, (await client.ReadAsync<ApplicationResponse>(url)).Offer!.YearlyTotal);

        Assert.Equal((OfferAnswer.Pending, ApplicationStatus.Offer), (offers[1].Answer, offers[1].Steps[^1].Status));
        var accepted = await client.SendAsync<OfferResponse>(HttpMethod.Post, $"{url}/offer/answer", new AnswerOfferRequest(OfferAnswer.Accepted));
        Assert.Equal((OfferAnswer.Accepted, false), (accepted.Answer, accepted.AnsweredOn is null));
        Assert.Equal(OfferAnswer.Accepted, (await client.ReadAsync<ApplicationResponse>(url)).Offer!.Answer);

        // An answered offer goes below the ones that still wait.
        await client.SendAsync<OfferResponse>(HttpMethod.Post, $"{url}/offer/answer", new AnswerOfferRequest(OfferAnswer.Pending));
        await client.SendAsync<OfferResponse>(HttpMethod.Post, $"{secondUrl}/offer/answer", new AnswerOfferRequest(OfferAnswer.Declined));
        Assert.Equal(["Acme", "Second"], (await client.ReadAsync<List<OfferResponse>>("/api/offers")).Select(o => o.Company));

        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Delete, $"{url}/offer");
        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Delete, secondUrl);
        Assert.Empty(await client.ReadAsync<List<OfferResponse>>("/api/offers"));
    }

    [Fact]
    public async Task Another_user_gets_404_and_an_empty_list()
    {
        var owner = await api.NewUserAsync();
        var other = await api.NewUserAsync();
        var url = await AddApplicationAsync(owner);
        await owner.SendAsync<OfferResponse>(HttpMethod.Put, $"{url}/offer", Details);

        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Put, $"{url}/offer", Details);
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Delete, $"{url}/offer");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"{url}/offer/answer", new AnswerOfferRequest(OfferAnswer.Accepted));
        Assert.Empty(await other.ReadAsync<List<OfferResponse>>("/api/offers"));
        Assert.Single(await owner.ReadAsync<List<OfferResponse>>("/api/offers"));
    }
}
