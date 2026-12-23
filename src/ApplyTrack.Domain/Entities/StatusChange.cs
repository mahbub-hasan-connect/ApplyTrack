using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Domain.Entities;

/// <summary>One row of an application's timeline: it moved from one status to another on a day.</summary>
public sealed class StatusChange : BaseEntity
{
    /// <summary>Maximum length of the note.</summary>
    public const int NoteMaxLength = 300;

    // Required by EF Core to rebuild the object from the database.
    private StatusChange()
    {
    }

    internal StatusChange(int sequence, ApplicationStatus? from, ApplicationStatus to, DateOnly occurredOn, string? note)
    {
        Sequence = sequence;
        FromStatus = from;
        ToStatus = to;
        OccurredOn = occurredOn;
        Note = Guard.Optional(note, "Note", NoteMaxLength);
    }

    /// <summary>The application this row belongs to.</summary>
    public Guid JobApplicationId { get; private set; }

    /// <summary>1, 2, 3... within the application. Several changes can share a day, so the date alone gives no order.</summary>
    public int Sequence { get; private set; }

    /// <summary>The status before; null on the first row.</summary>
    public ApplicationStatus? FromStatus { get; private set; }

    /// <summary>The status after.</summary>
    public ApplicationStatus ToStatus { get; private set; }

    /// <summary>The day it happened.</summary>
    public DateOnly OccurredOn { get; private set; }

    /// <summary>Optional note.</summary>
    public string? Note { get; private set; }

    internal void MoveTo(DateOnly date) => OccurredOn = date;
}
