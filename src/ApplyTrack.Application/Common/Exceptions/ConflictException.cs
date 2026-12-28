namespace ApplyTrack.Application.Common.Exceptions;

/// <summary>
/// Thrown when something was changed elsewhere after the user opened it, so saving would undo that change.
/// The API turns this into a 409 Conflict response.
/// </summary>
/// <param name="message">A clear, user-facing description of what happened.</param>
public sealed class ConflictException(string message) : Exception(message);
