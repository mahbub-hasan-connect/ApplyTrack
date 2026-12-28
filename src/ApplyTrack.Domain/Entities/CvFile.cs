using ApplyTrack.Domain.Common;

namespace ApplyTrack.Domain.Entities;

/// <summary>
/// A file of a CV: an uploaded PDF or Word document, or the photo on a CV. It never changes after it was saved, so two
/// CVs can use the same one. Replacing a file means saving another one.
/// </summary>
public sealed class CvFile : BaseEntity
{
    /// <summary>Maximum length of the file name.</summary>
    public const int NameMaxLength = 120;

    // Required by EF Core to rebuild the object from the database.
    private CvFile()
    {
    }

    /// <summary>Creates a file. The caller has checked its content.</summary>
    public CvFile(Guid userId, string name, string contentType, byte[] content)
    {
        UserId = userId;
        Name = name;
        ContentType = contentType;
        Content = content;
        Size = content.Length;
    }

    /// <summary>The owner. Only this user can read it.</summary>
    public Guid UserId { get; private set; }

    /// <summary>File name with its ending.</summary>
    public string Name { get; private set; } = string.Empty;

    /// <summary>Media type, decided by the server from the content.</summary>
    public string ContentType { get; private set; } = string.Empty;

    /// <summary>Size in bytes.</summary>
    public int Size { get; private set; }

    /// <summary>The file itself.</summary>
    public byte[] Content { get; private set; } = [];
}
