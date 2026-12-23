using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Application.Features.Interviews;
using ApplyTrack.Domain.Enums;
using ClosedXML.Excel;

namespace ApplyTrack.IntegrationTests;

/// <summary>Excel and CSV export, on a real database.</summary>
[Collection(ApiCollection.Name)]
public sealed class ExportTests(ApiFixture api)
{
    private static Task<ApplicationResponse> AddAsync(HttpClient client, string company, JobSource source) =>
        client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", new CreateApplicationRequest
        {
            Company = company,
            Role = "Developer",
            Source = source,
            Status = ApplicationStatus.Applied,
            AppliedOn = new(2026, 1, 10),
            SalaryMin = 25_000
        });

    [Fact]
    public async Task Excel_has_real_dates_and_numbers_and_never_a_formula()
    {
        var client = await api.NewUserAsync();
        var application = await AddAsync(client, "=1+1", JobSource.Bdjobs);
        await client.SendAsync<InterviewResponse>(HttpMethod.Post, $"/api/applications/{application.Id}/interviews",
            new AddInterviewRequest { Round = InterviewRound.HrScreen, StartsAtUtc = new DateTime(2026, 2, 1, 19, 30, 0, DateTimeKind.Utc) });

        var response = await client.GetAsync("/api/export/applications.xlsx");
        Assert.Matches(@"^applytrack-applications-\d{4}-\d\d-\d\d\.xlsx$", response.Content.Headers.ContentDisposition!.FileName!);

        using var workbook = new XLWorkbook(await response.Content.ReadAsStreamAsync());
        var row = workbook.Worksheet("Applications").Row(2);
        Assert.Equal(("=1+1", false), (row.Cell(1).GetText(), row.Cell(1).HasFormula));
        Assert.Equal((new DateTime(2026, 1, 10), 25_000d), (row.Cell(8).GetDateTime(), row.Cell(10).GetDouble()));

        // 19:30 UTC is 1:30 AM on the next day in Bangladesh.
        var interview = workbook.Worksheet("Interviews").Row(2);
        Assert.Equal(("HR screen", new DateTime(2026, 2, 2)), (interview.Cell(3).GetText(), interview.Cell(4).GetDateTime()));
        Assert.Equal(new TimeSpan(1, 30, 0), interview.Cell(5).GetTimeSpan());
    }

    [Fact]
    public async Task Uses_the_filters_ignores_the_page_and_shows_only_own_rows()
    {
        var client = await api.NewUserAsync();
        var other = await api.NewUserAsync();
        await AddAsync(client, "First", JobSource.Bdjobs);
        await AddAsync(client, "Second", JobSource.Bdjobs);
        await AddAsync(client, "Third", JobSource.Email);

        var csv = await client.GetStringAsync("/api/export/applications.csv?source=Bdjobs&sort=company&dir=asc&page=2&pageSize=1");
        Assert.Equal(["Company", "First", "Second", ""], csv.TrimStart('\uFEFF').Split("\r\n").Select(line => line.Split(',')[0]));

        var othersCsv = await other.GetStringAsync("/api/export/applications.csv");
        Assert.DoesNotContain("First", othersCsv, StringComparison.Ordinal);
    }
}
