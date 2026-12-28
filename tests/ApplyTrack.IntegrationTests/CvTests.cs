using System.IO.Compression;
using System.Net;
using System.Net.Http.Headers;
using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Application.Features.CvDocuments;
using ApplyTrack.Application.Features.CvVersions;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;
using ApplyTrack.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ApplyTrack.IntegrationTests;

/// <summary>My Profile, CV versions and the CV of one job: separate copies, private files, and the lock after sending.</summary>
[Collection(ApiCollection.Name)]
public sealed class CvTests(ApiFixture api)
{
    private const string Profile = "/api/profile";
    private static readonly byte[] Pdf = "%PDF-1.7 example"u8.ToArray();

    [Fact]
    public async Task Profile_starts_with_the_account_and_keeps_what_is_saved()
    {
        var client = await api.NewUserAsync("Example Person");
        var empty = await client.ReadAsync<CvProfileResponse>(Profile);
        Assert.Equal(("Example Person", (DateTime?)null), (empty.Content.Personal.FullName, empty.UpdatedAtUtc));

        var saved = await SaveProfileAsync(client, "Backend Developer বাংলা");
        await client.ExpectAsync(HttpStatusCode.Conflict, HttpMethod.Put, Profile, new SaveCvContentRequest(saved.Content, null));
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Put, Profile, new SaveCvContentRequest(null, saved.UpdatedAtUtc));

        var read = await client.ReadAsync<CvProfileResponse>(Profile);
        Assert.Equal("Backend Developer বাংলা", read.Content.Personal.Title);
        Assert.Equal("Example Ltd", read.Content.Sections.Single(s => s.Kind == CvSectionKind.Experience).Entries.Single().Subtitle);
    }

    [Fact]
    public async Task Profile_version_and_job_CV_never_change_each_other()
    {
        var client = await api.NewUserAsync();
        await SaveProfileAsync(client, "From profile");
        var version = await NewVersionAsync(client, "Backend CV");
        var versionCv = await MakeAsync(client, $"/api/cv-versions/{version.Id}", null);
        Assert.Equal(("From profile", "My Profile"), (versionCv.Content!.Personal.Title, versionCv.StartedFrom));

        var job = await NewJobAsync(client, ApplicationStatus.Saved);
        var jobCv = await MakeAsync(client, $"/api/applications/{job.Id}", version.Id);
        Assert.Equal(("Backend CV", "Acme"), (jobCv.StartedFrom, jobCv.Name));

        Assert.True((await client.ReadAsync<ApplicationListResponse>("/api/applications")).Items.Single().HasOwnCv);
        await SaveCvAsync(client, jobCv, "For Acme");
        await SaveCvAsync(client, versionCv, "For all backend jobs");

        Assert.Equal("From profile", (await client.ReadAsync<CvProfileResponse>(Profile)).Content.Personal.Title);
        Assert.Equal("For all backend jobs", (await client.ReadAsync<CvDocumentResponse>($"/api/cvs/{versionCv.Id}")).Content!.Personal.Title);
        Assert.Equal("For Acme", (await client.ReadAsync<CvDocumentResponse>($"/api/cvs/{jobCv.Id}")).Content!.Personal.Title);

        // An editor that was opened before the last save does not win in silence.
        await client.ExpectAsync(HttpStatusCode.Conflict, HttpMethod.Put, $"/api/cvs/{jobCv.Id}", new SaveCvContentRequest(jobCv.Content, jobCv.UpdatedAtUtc));

        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Post, $"/api/cvs/{jobCv.Id}/save-as-version", new SaveAsVersionRequest("Acme style", null));
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Post, $"/api/cvs/{jobCv.Id}/save-as-version", new SaveAsVersionRequest("acme STYLE", null));
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Post, $"/api/applications/{job.Id}/cv", new MakeCvRequest(null));

        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Delete, $"/api/cvs/{jobCv.Id}");
        var after = await client.ReadAsync<ApplicationResponse>($"/api/applications/{job.Id}");
        Assert.Equal((null, null), (after.Cv, after.CvVersionId));
        Assert.All(await client.ReadAsync<List<CvVersionResponse>>("/api/cv-versions"), v => Assert.NotNull(v.Document));
    }

    [Fact]
    public async Task Sent_CV_is_locked_until_the_user_unlocks_it()
    {
        var client = await api.NewUserAsync();
        var job = await NewJobAsync(client, ApplicationStatus.Saved);
        var cv = await MakeAsync(client, $"/api/applications/{job.Id}", null);
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Post, $"/api/cvs/{cv.Id}/unlock");

        var applied = await client.SendAsync<ApplicationResponse>(HttpMethod.Post, $"/api/applications/{job.Id}/status", new ChangeStatusRequest(ApplicationStatus.Applied));
        Assert.True(applied.Cv!.IsLocked);
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Put, $"/api/cvs/{cv.Id}", new SaveCvContentRequest(cv.Content, null));
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Delete, $"/api/cvs/{cv.Id}");
        Assert.Equal(HttpStatusCode.BadRequest, (await UploadAsync(client, $"/api/applications/{job.Id}", Pdf)).StatusCode);

        Assert.False((await client.SendAsync<CvDocumentResponse>(HttpMethod.Post, $"/api/cvs/{cv.Id}/unlock")).IsLocked);
        await SaveCvAsync(client, cv, "Corrected");
        Assert.True((await client.SendAsync<CvDocumentResponse>(HttpMethod.Post, $"/api/cvs/{cv.Id}/lock")).IsLocked);
    }

    [Fact]
    public async Task Chosen_version_is_copied_when_it_has_a_CV_and_stays_a_name_when_it_has_none()
    {
        var client = await api.NewUserAsync();
        var onlyName = await NewVersionAsync(client, "Old name");
        var full = await NewVersionAsync(client, "Full CV");
        var fullCv = await MakeAsync(client, $"/api/cv-versions/{full.Id}", null);

        var old = await NewJobAsync(client, ApplicationStatus.Applied, onlyName.Id);
        Assert.Equal(("Old name", null), (old.CvVersionName, old.Cv));
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Post, $"/api/applications/{old.Id}/cv", new MakeCvRequest(onlyName.Id));

        var sent = await NewJobAsync(client, ApplicationStatus.Applied, full.Id);
        Assert.Equal(("Full CV", true), (sent.Cv!.StartedFrom, sent.Cv.IsLocked));
        await SaveCvAsync(client, fullCv, "Changed later");
        Assert.Null((await client.ReadAsync<CvDocumentResponse>($"/api/cvs/{sent.Cv.Id}")).Content!.Personal.Title);
    }

    [Fact]
    public async Task Files_are_checked_kept_private_and_cleaned_up()
    {
        var client = await api.NewUserAsync();
        var other = await api.NewUserAsync();
        var version = await NewVersionAsync(client, "Uploaded");
        var url = $"/api/cv-versions/{version.Id}";

        Assert.Equal(HttpStatusCode.BadRequest, (await UploadAsync(client, url, "<html>not a pdf"u8.ToArray())).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await UploadAsync(client, url, Zip("other.txt"))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await UploadAsync(client, url, [.. Pdf, .. new byte[CvFileCheck.MaxBytes]])).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await UploadAsync(client, url, Zip("word/document.xml"), "../my cv বাংলা.exe")).StatusCode);
        Assert.Equal("my cv বাংলা.exe.docx", (await VersionAsync(client, version.Id)).Document!.FileName);
        Assert.Equal(HttpStatusCode.NoContent, (await UploadAsync(client, url, Pdf, "cv.PDF")).StatusCode);

        var document = (await VersionAsync(client, version.Id)).Document!;
        using (var download = await client.GetAsync($"/api/cvs/{document.Id}/file"))
        {
            Assert.Equal(Pdf, await download.Content.ReadAsByteArrayAsync());
            Assert.Equal("attachment", download.Content.Headers.ContentDisposition!.DispositionType);
            Assert.Equal("cv.pdf", download.Content.Headers.ContentDisposition.FileNameStar);
            Assert.True(download.Headers.CacheControl!.NoStore);
            Assert.Equal("nosniff", download.Headers.GetValues("X-Content-Type-Options").Single());
        }

        var job = await NewJobAsync(client, ApplicationStatus.Saved, version.Id);
        Assert.Equal("cv.pdf", job.Cv!.FileName);
        Assert.Equal(1, await CountFilesAsync(document.Id));

        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Get, $"/api/cvs/{document.Id}/file");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Get, $"/api/cvs/{document.Id}");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Get, $"/api/cvs/{document.Id}/photo");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Put, $"/api/cvs/{document.Id}", new SaveCvContentRequest(null, null));
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Delete, $"/api/cvs/{document.Id}");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"/api/cvs/{document.Id}/lock");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"/api/cvs/{document.Id}/unlock");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"/api/cvs/{document.Id}/save-as-version", new SaveAsVersionRequest("Mine", null));
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"{url}/cv", new MakeCvRequest(null));
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"/api/applications/{job.Id}/cv", new MakeCvRequest(null));
        Assert.Equal(HttpStatusCode.NotFound, (await UploadAsync(other, url, Pdf)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await UploadAsync(other, $"/api/applications/{job.Id}", Pdf)).StatusCode);
        var otherVersion = await NewVersionAsync(other, "Theirs");
        await other.ExpectAsync(HttpStatusCode.NotFound, HttpMethod.Post, $"/api/cv-versions/{otherVersion.Id}/cv", new MakeCvRequest(version.Id));

        // The job keeps the shared file when the version loses its CV. The last one to go takes the file with it.
        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Delete, $"/api/cvs/{document.Id}");
        Assert.Equal(Pdf, await client.GetByteArrayAsync($"/api/cvs/{job.Cv.Id}/file"));
        var userFiles = await OwnerOfAsync(job.Cv.Id);
        await client.ExpectAsync(HttpStatusCode.NoContent, HttpMethod.Delete, $"/api/applications/{job.Id}");
        using var scope = api.Services.CreateScope();
        Assert.Equal(0, await scope.ServiceProvider.GetRequiredService<AppDbContext>().CvFiles.CountAsync(f => f.UserId == userFiles));
    }

    [Fact]
    public async Task Photo_on_a_CV_is_a_copy()
    {
        var client = await api.NewUserAsync();
        var version = await NewVersionAsync(client, "With photo");
        var cv = await MakeAsync(client, $"/api/cv-versions/{version.Id}", null);
        var withPhoto = new SaveCvContentRequest(cv.Content! with { Shown = [CvField.Photo] }, null);
        await client.ExpectAsync(HttpStatusCode.BadRequest, HttpMethod.Put, $"/api/cvs/{cv.Id}", withPhoto);

        byte[] photo = [0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3, 4, 5, 6, 7, 8];
        using var body = new ByteArrayContent(photo);
        body.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
        (await client.PutAsync("/api/auth/me/photo", body)).EnsureSuccessStatusCode();
        Assert.True((await client.SendAsync<CvDocumentResponse>(HttpMethod.Put, $"/api/cvs/{cv.Id}", withPhoto)).HasPhoto);

        (await client.DeleteAsync("/api/auth/me/photo")).EnsureSuccessStatusCode();
        Assert.Equal(photo, await client.GetByteArrayAsync($"/api/cvs/{cv.Id}/photo"));
    }

    private static async Task<CvProfileResponse> SaveProfileAsync(HttpClient client, string title)
    {
        var profile = await client.ReadAsync<CvProfileResponse>(Profile);
        var content = profile.Content with
        {
            Personal = profile.Content.Personal with { Title = title },
            Sections = [new CvSection { Kind = CvSectionKind.Experience, Entries = [new CvEntry { Title = "Developer", Subtitle = "Example Ltd" }] }]
        };
        return await client.SendAsync<CvProfileResponse>(HttpMethod.Put, Profile, new SaveCvContentRequest(content, profile.UpdatedAtUtc));
    }

    private static Task<CvDocumentResponse> SaveCvAsync(HttpClient client, CvDocumentResponse cv, string title) =>
        client.SendAsync<CvDocumentResponse>(HttpMethod.Put, $"/api/cvs/{cv.Id}",
            new SaveCvContentRequest(cv.Content! with { Personal = cv.Content.Personal with { Title = title } }, null));

    private static Task<CvVersionResponse> NewVersionAsync(HttpClient client, string name) =>
        client.SendAsync<CvVersionResponse>(HttpMethod.Post, "/api/cv-versions", new SaveCvVersionRequest(name, null));

    private static async Task<CvVersionResponse> VersionAsync(HttpClient client, Guid id) =>
        (await client.ReadAsync<List<CvVersionResponse>>("/api/cv-versions")).Single(v => v.Id == id);

    private static Task<CvDocumentResponse> MakeAsync(HttpClient client, string owner, Guid? versionId) =>
        client.SendAsync<CvDocumentResponse>(HttpMethod.Post, $"{owner}/cv", new MakeCvRequest(versionId));

    private static Task<ApplicationResponse> NewJobAsync(HttpClient client, ApplicationStatus status, Guid? versionId = null) =>
        client.SendAsync<ApplicationResponse>(HttpMethod.Post, "/api/applications", new CreateApplicationRequest
        {
            Company = "Acme",
            Role = "Developer",
            Status = status,
            AppliedOn = status == ApplicationStatus.Saved ? null : new(2026, 1, 10),
            CvVersionId = versionId
        });

    private static async Task<HttpResponseMessage> UploadAsync(HttpClient client, string owner, byte[] content, string name = "cv.pdf")
    {
        using var body = new ByteArrayContent(content);
        body.Headers.ContentType = new MediaTypeHeaderValue(CvFileCheck.Pdf);
        using var request = new HttpRequestMessage(HttpMethod.Put, $"{owner}/cv/file") { Content = body };
        request.Headers.Add("X-File-Name", Uri.EscapeDataString(name));
        return await client.SendAsync(request);
    }

    private static byte[] Zip(string entry)
    {
        using var stream = new MemoryStream();
        using (var zip = new ZipArchive(stream, ZipArchiveMode.Create, leaveOpen: true))
        {
            zip.CreateEntry(entry);
        }

        return stream.ToArray();
    }

    private async Task<Guid> OwnerOfAsync(Guid documentId)
    {
        using var scope = api.Services.CreateScope();
        return await scope.ServiceProvider.GetRequiredService<AppDbContext>().CvDocuments.Where(d => d.Id == documentId).Select(d => d.UserId).SingleAsync();
    }

    private async Task<int> CountFilesAsync(Guid documentId)
    {
        var owner = await OwnerOfAsync(documentId);
        using var scope = api.Services.CreateScope();
        return await scope.ServiceProvider.GetRequiredService<AppDbContext>().CvFiles.CountAsync(f => f.UserId == owner);
    }
}
