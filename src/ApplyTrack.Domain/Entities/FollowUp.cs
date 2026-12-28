using ApplyTrack.Domain.Common;

namespace ApplyTrack.Domain.Entities;

/// <summary>Something to do for an application on a day. Add it with <see cref="JobApplication.AddFollowUp"/>.</summary>
public sealed class FollowUp : BaseEntity
{
    /// <summary>Maximum length of the title.</summary>
    public const int TitleMaxLength = 150;

    // Required by EF Core to rebuild the object from the database.
    private FollowUp()
    {
    }

    internal FollowUp(string? title, DateOnly dueOn) => Update(title, dueOn);

    /// <summary>The application this belongs to.</summary>
    public Guid JobApplicationId { get; private set; }

    /// <summary>What to do.</summary>
    public string Title { get; private set; } = string.Empty;

    /// <summary>The day to do it.</summary>
    public DateOnly DueOn { get; private set; }

    /// <summary>When it was ticked off (UTC); null while it is open.</summary>
    public DateTime? DoneAtUtc { get; private set; }

    /// <summary>Changes the title and the day.</summary>
    public void Update(string? title, DateOnly dueOn)
    {
        Title = Guard.Required(title, "Title", TitleMaxLength);
        DueOn = dueOn == default ? throw new DomainException("Due date is required.") : Guard.Day(dueOn, "Due date");
    }

    /// <summary>Ticks it off. Ticking it again keeps the first time.</summary>
    public void Complete(DateTime nowUtc) => DoneAtUtc ??= nowUtc;

    /// <summary>Opens it again.</summary>
    public void Reopen() => DoneAtUtc = null;
}
