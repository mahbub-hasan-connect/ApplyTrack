namespace ApplyTrack.Domain.Enums;

/// <summary>What the user said to an offer.</summary>
public enum OfferAnswer
{
    /// <summary>Not answered yet.</summary>
    Pending,

    /// <summary>The user said yes.</summary>
    Accepted,

    /// <summary>The user said no.</summary>
    Declined
}
