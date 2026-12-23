using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.FollowUps;

// Request and response shapes for the follow-up endpoints.

/// <summary>Body of "add" and "edit".</summary>
/// <param name="Title">What to do (required).</param>
/// <param name="DueOn">The day to do it (required).</param>
public sealed record SaveFollowUpRequest(string? Title, DateOnly DueOn);

/// <summary>One follow-up.</summary>
/// <param name="Id">Follow-up id.</param>
/// <param name="Title">What to do.</param>
/// <param name="DueOn">The day to do it.</param>
/// <param name="DoneAtUtc">When it was ticked off (UTC); null while it is open.</param>
public sealed record FollowUpResponse(Guid Id, string Title, DateOnly DueOn, DateTime? DoneAtUtc)
{
    internal static FollowUpResponse From(FollowUp f) => new(f.Id, f.Title, f.DueOn, f.DoneAtUtc);
}
