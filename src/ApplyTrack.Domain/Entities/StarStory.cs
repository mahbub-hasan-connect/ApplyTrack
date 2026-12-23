using ApplyTrack.Domain.Common;

namespace ApplyTrack.Domain.Entities;

/// <summary>
/// An answer for "tell me about a time when..." questions, in four parts:
/// situation, task, action, result. It belongs to the user, so it can be used for any interview.
/// </summary>
public sealed class StarStory : BaseEntity
{
    /// <summary>Maximum length of the title.</summary>
    public const int TitleMaxLength = 120;

    /// <summary>Maximum length of each part.</summary>
    public const int PartMaxLength = 2000;

    // Required by EF Core to rebuild the object from the database.
    private StarStory()
    {
    }

    /// <summary>The owner.</summary>
    public Guid UserId { get; private set; }

    /// <summary>Short name of the story.</summary>
    public string Title { get; private set; } = string.Empty;

    /// <summary>What was going on.</summary>
    public string? Situation { get; private set; }

    /// <summary>What had to be done.</summary>
    public string? Task { get; private set; }

    /// <summary>What the user did.</summary>
    public string? Action { get; private set; }

    /// <summary>What came out of it.</summary>
    public string? Result { get; private set; }

    /// <summary>Creates a story.</summary>
    public static StarStory Create(Guid userId, string? title, string? situation, string? task, string? action, string? result)
    {
        var story = new StarStory { UserId = userId };
        story.Update(title, situation, task, action, result);
        return story;
    }

    /// <summary>Changes the title and the four parts.</summary>
    public void Update(string? title, string? situation, string? task, string? action, string? result)
    {
        Title = Guard.Required(title, "Title", TitleMaxLength);
        Situation = Guard.Optional(situation, "Situation", PartMaxLength);
        Task = Guard.Optional(task, "Task", PartMaxLength);
        Action = Guard.Optional(action, "Action", PartMaxLength);
        Result = Guard.Optional(result, "Result", PartMaxLength);
    }
}
