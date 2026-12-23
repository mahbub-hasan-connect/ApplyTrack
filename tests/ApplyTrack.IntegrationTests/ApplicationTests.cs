using System.Net;
using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Application.Features.Board;
using ApplyTrack.Application.Features.CvVersions;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.IntegrationTests;

/// <summary>Applications, status changes, CV versions and the list query, on a real database.</summary>
[Collection(ApiCollection.Name)]
public sealed class ApplicationTests(ApiFixture api)
{
    private static readonly DateOnly AppliedOn = new(2026, 1, 10);

    private static CreateApplicationRequest New(string company = "Acme") => new()
    {
        Company = company,
        Role = "Developer",
        Status = ApplicationStatus.Applied,
        AppliedOn = AppliedOn
    };

    [Fact]
    public async Task Create_change_status_undo_edit_and_delete()
    {
        var client = await api.NewUserAsync();
        var created = await client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", New() with { Notes = "বাংলা নোট" });
        var url = $"/api/applications/{created.Id}";

        var moved = await client.SendAsync<ApplicationResponse>(HttpMethod.Post, $"{url}/status",
            new ChangeStatusRequest(ApplicationStatus.Interview, Note: "Phone call"));
        Assert.Equal(["Applied", "Interview"], moved.Timeline.Select(c => c.ToStatus.ToString()));
        Assert.Equal("Phone call", moved.Timeline[^1].Note);

        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Delete, $"{url}/status/{moved.Timeline[0].Id}");
        var undone = await client.SendAsync<ApplicationResponse>(HttpMethod.Delete, $"{url}/status/{moved.Timeline[^1].Id}");
        Assert.Equal(ApplicationStatus.Applied, undone.Status);

        var edited = await client.SendAsync<ApplicationResponse>(HttpMethod.Put, url,
            new UpdateApplicationRequest { Company = "Acme 2", Role = "Developer", AppliedOn = AppliedOn.AddDays(1), Notes = undone.Notes });
        Assert.Equal(AppliedOn.AddDays(1), edited.Timeline[0].OccurredOn);

        var read = await client.ReadAsync<ApplicationResponse>(url);
        Assert.Equal(("Acme 2", "বাংলা নোট", 1), (read.Company, read.Notes, read.Timeline.Count));
        Assert.Equal(DateTimeKind.Utc, read.UpdatedAtUtc.Kind);

        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Delete, url);
        await client.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Get, url);
    }

    [Fact]
    public async Task Broken_rules_and_bad_values_give_400()
    {
        var client = await api.NewUserAsync();

        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Post, "/api/applications", New("  "));
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Post, "/api/applications", new { company = "A", role = "B", status = "Nope" });
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Post, "/api/applications", new { company = "A", role = "B", status = 1 });
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Get, "/api/applications?pageSize=101");
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Get, "/api/applications?status=Nope");
    }

    [Fact]
    public async Task Another_user_gets_404_for_everything_and_an_empty_list()
    {
        var owner = await api.NewUserAsync();
        var other = await api.NewUserAsync();
        var application = await owner.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", New());
        var cv = await owner.SendAsync<CvVersionResponse>(HttpMethod.Post, "/api/cv-versions", new SaveCvVersionRequest("Mine", null));
        var url = $"/api/applications/{application.Id}";

        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Get, url);
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Put, url, new UpdateApplicationRequest { Company = "X", Role = "Y" });
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"{url}/status", new ChangeStatusRequest(ApplicationStatus.Offer));
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Delete, $"{url}/status/{application.Timeline[0].Id}");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Delete, url);
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Put, $"/api/cv-versions/{cv.Id}", new SaveCvVersionRequest("Stolen", null));
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"/api/cv-versions/{cv.Id}/archive");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"/api/cv-versions/{cv.Id}/restore");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Delete, $"/api/cv-versions/{cv.Id}");
        await other.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Post, "/api/applications", New() with { CvVersionId = cv.Id });

        Assert.Equal(0, (await other.ReadAsync<ApplicationListResponse>("/api/applications")).Total);
        Assert.Empty(await other.ReadAsync<List<CvVersionResponse>>("/api/cv-versions"));
        Assert.Equal("Acme", (await owner.ReadAsync<ApplicationResponse>(url)).Company);
    }

    [Fact]
    public async Task Board_has_all_seven_columns_newest_change_first_and_only_own_cards()
    {
        var client = await api.NewUserAsync();
        var first = await client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", New("First"));
        await client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", New("Second"));
        await client.SendAsync<ApplicationResponse>(HttpMethod.Post, $"/api/applications/{first.Id}/status", new ChangeStatusRequest(ApplicationStatus.Rejected));
        await client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", New("Third"));

        var board = await client.ReadAsync<List<BoardColumn>>("/api/board");
        Assert.Equal(Enum.GetValues<ApplicationStatus>(), board.Select(c => c.Status));
        Assert.Equal([0, 2, 0, 0, 0, 1, 0], board.Select(c => c.Count));
        Assert.Equal(["Third", "Second"], board[1].Cards.Select(c => c.Company));

        var other = await api.NewUserAsync();
        Assert.All(await other.ReadAsync<List<BoardColumn>>("/api/board"), c => Assert.Empty(c.Cards));
    }

    [Fact]
    public async Task Deleting_an_application_keeps_its_cv_version()
    {
        var client = await api.NewUserAsync();
        var cv = await client.SendAsync<CvVersionResponse>(HttpMethod.Post, "/api/cv-versions", new SaveCvVersionRequest("CV 1", null));
        var application = await client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", New() with { CvVersionId = cv.Id });
        Assert.Equal("CV 1", application.CvVersionName);

        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Delete, $"/api/cv-versions/{cv.Id}");
        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Delete, $"/api/applications/{application.Id}");

        var left = Assert.Single(await client.ReadAsync<List<CvVersionResponse>>("/api/cv-versions"));
        Assert.Equal(0, left.UseCount);
    }

    [Fact]
    public async Task Every_filter_and_sort_works_in_the_database()
    {
        var client = await api.NewUserAsync();
        var cv = await client.SendAsync<CvVersionResponse>(HttpMethod.Post, "/api/cv-versions", new SaveCvVersionRequest("CV 1", null));

        await Add(New("Beta") with { Source = JobSource.Bdjobs, JobType = JobType.FullTime, WorkModel = WorkModel.Remote, AppliedOn = new(2026, 1, 3), DeadlineOn = new(2026, 2, 1), SalaryMin = 30_000 });
        await Add(New("alpha") with { Role = "AI Developer Intern", Status = ApplicationStatus.Offer, Location = "Dhaka 100%", CvVersionId = cv.Id, AppliedOn = new(2026, 1, 1), SalaryMin = 20_000, SalaryMax = 40_000 });
        await Add(New("Gamma") with { RoleArea = RoleArea.Marketing, Status = ApplicationStatus.Saved, AppliedOn = null, Notes = "Ask for REMOTE days", DeadlineOn = new(2026, 1, 15), WorkModel = WorkModel.Hybrid });

        await Expect("", "Gamma", "alpha", "Beta");
        await Expect("?sort=updated&dir=asc", "Beta", "alpha", "Gamma");
        await Expect("?sort=company&dir=asc", "alpha", "Beta", "Gamma");
        await Expect("?sort=applied&dir=asc", "alpha", "Beta", "Gamma");
        await Expect("?sort=applied&dir=desc", "Beta", "alpha", "Gamma");
        await Expect("?sort=deadline&dir=asc", "Gamma", "Beta", "alpha");
        await Expect("?sort=deadline&dir=desc", "Beta", "Gamma", "alpha");
        await Expect("?sort=status&dir=asc", "Gamma", "Beta", "alpha");
        await Expect("?sort=status&dir=desc", "alpha", "Beta", "Gamma");
        await Expect("?sort=role&dir=asc", "alpha", "Gamma", "Beta");
        await Expect("?sort=salary&dir=asc", "Beta", "alpha", "Gamma");
        await Expect("?sort=salary&dir=desc", "alpha", "Beta", "Gamma");
        await Expect("?sort=added&dir=asc", "Beta", "alpha", "Gamma");
        await Expect("?sort=added&dir=desc", "Gamma", "alpha", "Beta");

        await Expect("?q=ALPHA", "alpha");
        await Expect("?q=remote", "Gamma");
        await Expect("?q=100%25", "alpha");
        await Expect("?q=%25%25");
        await Expect("?status=Saved&status=Offer", "Gamma", "alpha");
        await Expect("?source=Bdjobs", "Beta");
        await Expect("?jobType=FullTime", "Beta");
        await Expect("?workModel=Remote&workModel=Hybrid", "Gamma", "Beta");
        await Expect("?roleArea=AiData", "alpha");
        await Expect("?roleArea=AiData&roleArea=Marketing", "Gamma", "alpha");
        await Expect($"?cvVersionId={cv.Id}", "alpha");
        await Expect("?page=2&pageSize=2", "Beta");

        Assert.Equal(3, (await client.ReadAsync<ApplicationListResponse>("/api/applications?page=2&pageSize=2")).Total);

        // The counts ignore the chosen kind of work, but not the other filters.
        var filtered = await client.ReadAsync<ApplicationListResponse>("/api/applications?roleArea=AiData&status=Offer&status=Applied");
        Assert.Equal([new(RoleArea.Software, 1), new(RoleArea.AiData, 1)], filtered.RoleAreas);

        Task Add(CreateApplicationRequest request) => client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", request);

        async Task Expect(string query, params string[] companies)
        {
            var list = await client.ReadAsync<ApplicationListResponse>($"/api/applications{query}");
            Assert.True(companies.SequenceEqual(list.Items.Select(i => i.Company)), $"{query} gave {string.Join(", ", list.Items.Select(i => i.Company))}");
        }
    }
}
