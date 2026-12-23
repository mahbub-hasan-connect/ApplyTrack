namespace ApplyTrack.Domain.Common;

/// <summary>Base type for every entity: a unique id and two timestamps.</summary>
/// <remarks>The database context fills in the timestamps when changes are saved.</remarks>
public abstract class BaseEntity
{
    /// <summary>Unique identifier of the entity.</summary>
    public Guid Id { get; protected set; } = Guid.NewGuid();

    /// <summary>When the entity was first saved (UTC).</summary>
    public DateTime CreatedAtUtc { get; private set; }

    /// <summary>When the entity was last saved (UTC).</summary>
    public DateTime UpdatedAtUtc { get; private set; }
}
