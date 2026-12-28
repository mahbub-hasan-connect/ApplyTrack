using ApplyTrack.Domain.Common;

namespace ApplyTrack.Domain.Entities;

/// <summary>"My Profile": everything a user can put on a CV. One per user.</summary>
public sealed class CvProfile : BaseEntity
{
    // Required by EF Core to rebuild the object from the database.
    private CvProfile()
    {
    }

    /// <summary>The owner. Only this user can see it.</summary>
    public Guid UserId { get; private set; }

    /// <summary>What the user filled in.</summary>
    public CvContent Content { get; private set; } = new();

    /// <summary>Creates the profile.</summary>
    public static CvProfile Create(Guid userId, CvContent content)
    {
        var profile = new CvProfile { UserId = userId };
        profile.Update(content);
        return profile;
    }

    /// <summary>Replaces what is in it. CVs made from it earlier keep their own copy.</summary>
    public void Update(CvContent content) => Content = content.Checked();
}
