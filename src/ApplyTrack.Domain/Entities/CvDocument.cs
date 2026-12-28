using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Domain.Entities;

/// <summary>
/// The CV itself: made in the app or an uploaded file. It belongs to one CV version or to one application, never to both,
/// so the CV of a job can change without touching any other.
/// </summary>
public sealed class CvDocument : BaseEntity
{
    /// <summary>Maximum length of <see cref="StartedFrom"/>.</summary>
    public const int StartedFromMaxLength = 80;

    // Required by EF Core to rebuild the object from the database.
    private CvDocument()
    {
    }

    /// <summary>The owner. Only this user can see it.</summary>
    public Guid UserId { get; private set; }

    /// <summary>The CV version it belongs to.</summary>
    public Guid? CvVersionId { get; private set; }

    /// <summary>The application it belongs to.</summary>
    public Guid? JobApplicationId { get; private set; }

    /// <summary>What the CV says, when it was made in the app.</summary>
    public CvContent? Content { get; private set; }

    /// <summary>The uploaded file, when it was not made in the app.</summary>
    public Guid? FileId { get; private set; }

    /// <summary>The photo printed on it. It is a copy, so a new profile photo does not change an old CV.</summary>
    public Guid? PhotoFileId { get; private set; }

    /// <summary>What it was copied from, in words: "My Profile" or the name of a CV version.</summary>
    public string? StartedFrom { get; private set; }

    /// <summary>
    /// The timeline row of the sending for which the user unlocked this CV. After an undo, sending again makes a new row,
    /// so the CV is locked again.
    /// </summary>
    public Guid? UnlockedFor { get; private set; }

    /// <summary>A CV made in the app.</summary>
    public static CvDocument Make(Guid userId, CvContent content, string? startedFrom) =>
        new() { UserId = userId, Content = content.Checked(), StartedFrom = Shorten(startedFrom) };

    /// <summary>A CV that is an uploaded file.</summary>
    public static CvDocument Upload(Guid userId, CvFile file) => new() { UserId = userId, FileId = file.Id };

    /// <summary>An independent copy, with the same owner and not yet used anywhere.</summary>
    public CvDocument Copy(string? startedFrom) => new()
    {
        UserId = UserId,
        Content = Content?.Checked(),
        FileId = FileId,
        PhotoFileId = PhotoFileId,
        StartedFrom = Shorten(startedFrom)
    };

    /// <summary>Makes it the CV of a version.</summary>
    public CvDocument For(CvVersion version)
    {
        CvVersionId = version.Id;
        return this;
    }

    /// <summary>Makes it the CV of an application.</summary>
    public CvDocument For(JobApplication application)
    {
        JobApplicationId = application.Id;
        return this;
    }

    /// <summary>True when this CV was sent and the user did not unlock it.</summary>
    public bool IsLocked(JobApplication? application) =>
        application?.SentChangeId is { } sent && UnlockedFor != sent;

    /// <summary>Lets the user change a CV that was sent.</summary>
    public void Unlock(JobApplication application) => UnlockedFor = application.SentChangeId;

    /// <summary>Protects the sent CV again.</summary>
    public void Lock() => UnlockedFor = null;

    /// <summary>Changes what the CV says.</summary>
    public void Update(CvContent content)
    {
        if (Content is null)
        {
            throw new DomainException("This CV is a file. Upload a new file to change it.");
        }

        Content = content.Checked();
    }

    /// <summary>Puts another file in place of the old one.</summary>
    public void ReplaceFile(CvFile file)
    {
        if (Content is not null)
        {
            throw new DomainException("This CV was made here. Remove it before you upload a file.");
        }

        FileId = file.Id;
    }

    /// <summary>True when the CV prints a photo.</summary>
    public bool WantsPhoto => Content?.Shown.Contains(CvField.Photo) ?? false;

    /// <summary>Sets or removes the photo.</summary>
    public void SetPhoto(CvFile? photo) => PhotoFileId = photo?.Id;

    private static string? Shorten(string? text) => text?.Length > StartedFromMaxLength ? text[..StartedFromMaxLength] : text;
}
