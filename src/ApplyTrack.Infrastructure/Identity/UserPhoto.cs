namespace ApplyTrack.Infrastructure.Identity;

/// <summary>A user's profile photo. It has its own table, so reading an account never loads the picture.</summary>
public sealed class UserPhoto
{
    /// <summary>The owner.</summary>
    public Guid UserId { get; set; }

    /// <summary>The picture itself.</summary>
    public byte[] Content { get; set; } = [];

    /// <summary>"image/jpeg" or "image/png".</summary>
    public string ContentType { get; set; } = string.Empty;
}
