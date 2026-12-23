using ApplyTrack.Domain.Common;

namespace ApplyTrack.Domain.Entities;

/// <summary>A named version of the user's CV, so they can see which one went to which application.</summary>
public sealed class CvVersion : BaseEntity
{
    /// <summary>Maximum length of the name.</summary>
    public const int NameMaxLength = 60;

    /// <summary>Maximum length of the note.</summary>
    public const int NoteMaxLength = 300;

    // Required by EF Core to rebuild the object from the database.
    private CvVersion()
    {
    }

    /// <summary>The owner.</summary>
    public Guid UserId { get; private set; }

    /// <summary>For example "Backend CV v3". Unique per user, ignoring case.</summary>
    public string Name { get; private set; } = string.Empty;

    /// <summary>What is special about this version.</summary>
    public string? Note { get; private set; }

    /// <summary>Archived versions are no longer offered for new applications.</summary>
    public bool IsArchived { get; private set; }

    /// <summary>Creates a CV version.</summary>
    public static CvVersion Create(Guid userId, string? name, string? note)
    {
        var version = new CvVersion { UserId = userId };
        version.Update(name, note);
        return version;
    }

    /// <summary>Changes the name and note.</summary>
    public void Update(string? name, string? note)
    {
        Name = Guard.Required(name, "Name", NameMaxLength);
        Note = Guard.Optional(note, "Note", NoteMaxLength);
    }

    /// <summary>Hides it from the picker. Old applications still show it.</summary>
    public void Archive() => IsArchived = true;

    /// <summary>Offers it in the picker again.</summary>
    public void Restore() => IsArchived = false;
}
