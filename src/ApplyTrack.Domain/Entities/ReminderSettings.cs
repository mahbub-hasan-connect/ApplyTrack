using ApplyTrack.Domain.Common;

namespace ApplyTrack.Domain.Entities;

/// <summary>Which reminders a user wants to see, and how early. A user without a row gets the values of <see cref="CreateDefault"/>.</summary>
public sealed class ReminderSettings : BaseEntity
{
    /// <summary>How early a deadline or an answer can be announced at most.</summary>
    public const int MaxDaysBefore = 14;

    private const int DefaultDaysBefore = 5;

    // Required by EF Core to rebuild the object from the database.
    private ReminderSettings()
    {
    }

    /// <summary>The owner.</summary>
    public Guid UserId { get; private set; }

    /// <summary>Remind one day and one hour before an interview.</summary>
    public bool Interviews { get; private set; } = true;

    /// <summary>Remind of the deadline of a saved job.</summary>
    public bool Deadlines { get; private set; } = true;

    /// <summary>So many days before the deadline.</summary>
    public int DeadlineDays { get; private set; } = DefaultDaysBefore;

    /// <summary>Remind of the last day to answer an offer.</summary>
    public bool Offers { get; private set; } = true;

    /// <summary>So many days before that day.</summary>
    public int OfferDays { get; private set; } = DefaultDaysBefore;

    /// <summary>Remind of a follow-up on its day.</summary>
    public bool FollowUps { get; private set; } = true;

    /// <summary>Tell when an application got no answer for a while.</summary>
    public bool NoAnswer { get; private set; } = true;

    /// <summary>Everything on, five days early.</summary>
    public static ReminderSettings CreateDefault(Guid userId) => new() { UserId = userId };

    /// <summary>Changes every choice.</summary>
    public void Update(bool interviews, bool deadlines, int deadlineDays, bool offers, int offerDays, bool followUps, bool noAnswer)
    {
        DeadlineDays = CheckDays(deadlineDays);
        OfferDays = CheckDays(offerDays);
        Interviews = interviews;
        Deadlines = deadlines;
        Offers = offers;
        FollowUps = followUps;
        NoAnswer = noAnswer;
    }

    private static int CheckDays(int days) =>
        days is >= 1 and <= MaxDaysBefore ? days : throw new DomainException($"Choose 1 to {MaxDaysBefore} days.");
}
