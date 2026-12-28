using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Tests.Domain;

public sealed class CvContentTests
{
    private static CvContent With(params CvSection[] sections) =>
        new() { Personal = new CvPersonal { FullName = " Test Person ", FathersName = "A Father" }, Sections = sections };

    [Fact]
    public void Every_part_is_there_once_and_the_order_of_the_user_stays()
    {
        var content = With(new() { Kind = CvSectionKind.Projects }, new() { Kind = CvSectionKind.Skills }).Checked();

        Assert.Equal("Test Person", content.Personal.FullName);
        Assert.Equal([CvSectionKind.Projects, CvSectionKind.Skills], content.Sections.Take(2).Select(s => s.Kind));
        Assert.Equal(Enum.GetValues<CvSectionKind>().Length, content.Sections.Count);
        Assert.Throws<DomainException>(() => With(new() { Kind = CvSectionKind.Skills }, new() { Kind = CvSectionKind.Skills }).Checked());
    }

    [Fact]
    public void New_CV_leaves_out_private_details_and_references()
    {
        var profile = With(new CvSection { Kind = CvSectionKind.References, Entries = [new() { Title = "Someone" }] }) with { Shown = [CvField.FathersName] };

        var cv = profile.Checked().ToNewCv();

        Assert.Equal([CvField.Email, CvField.Phone, CvField.City, CvField.Links], cv.Shown);
        Assert.Equal([CvSectionKind.References], cv.Sections.Where(s => !s.IsIncluded).Select(s => s.Kind));
    }

    [Fact]
    public void Bad_content_is_refused()
    {
        Assert.Throws<DomainException>(() => new CvContent().Checked());
        Assert.Throws<DomainException>(() => With(new CvSection { Kind = (CvSectionKind)99 }).Checked());
        Assert.Throws<DomainException>(() => (With() with { Shown = [(CvField)99] }).Checked());
        Assert.Throws<DomainException>(() => With(new CvSection { Kind = CvSectionKind.Education, Entries = [new() { Title = " " }] }).Checked());
        Assert.Throws<DomainException>(() => With(new CvSection
        {
            Kind = CvSectionKind.Education,
            Entries = [.. Enumerable.Range(0, CvContent.MaxEntries + 1).Select(i => new CvEntry { Title = $"{i}" })]
        }).Checked());
    }

    [Fact]
    public void Sent_CV_is_locked_until_unlocked_and_again_after_sending_again()
    {
        var today = ExampleApplications.Today;
        var application = JobApplication.Create(Guid.NewGuid(), new ApplicationDetails { Company = "Acme", Role = "Developer" }, ApplicationStatus.Saved, null, null, today);
        var cv = CvDocument.Make(application.UserId, With(), "My Profile").For(application);
        Assert.False(cv.IsLocked(application));

        application.ChangeStatus(ApplicationStatus.Applied, today, null, null, today);
        Assert.True(cv.IsLocked(application));
        cv.Unlock(application);
        Assert.False(cv.IsLocked(application));

        application.UndoLastChange(application.Timeline[^1].Id);
        Assert.False(cv.IsLocked(application));
        application.ChangeStatus(ApplicationStatus.Applied, today, null, null, today);
        Assert.True(cv.IsLocked(application));
    }
}
