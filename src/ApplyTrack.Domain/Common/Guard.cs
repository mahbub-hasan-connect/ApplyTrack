using System.Net.Mail;

namespace ApplyTrack.Domain.Common;

/// <summary>
/// Small checks used by the entities. Each throws a <see cref="DomainException"/> with a
/// clear message, so validation messages look the same everywhere.
/// </summary>
internal static class Guard
{
    /// <summary>The largest amount a decimal(12,2) column can hold.</summary>
    private const decimal MaxMoney = 9_999_999_999.99m;

    private const int MinYear = 2000;
    private const int MaxYear = 2100;

    /// <summary>Text that must be present. Returns it trimmed.</summary>
    public static string Required(string? value, string fieldName, int maxLength) =>
        Optional(value, fieldName, maxLength) ?? throw new DomainException($"{fieldName} is required.");

    /// <summary>Text that may be missing. Returns it trimmed, or null when empty.</summary>
    public static string? Optional(string? value, string fieldName, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        var trimmed = value.Trim();
        return trimmed.Length <= maxLength
            ? trimmed
            : throw new DomainException($"{fieldName} must be at most {maxLength} characters.");
    }

    /// <summary>
    /// An optional web address. Only http and https are allowed, because the app shows it as a
    /// link and an address like "javascript:..." would run code when clicked.
    /// </summary>
    public static string? OptionalUrl(string? value, string fieldName, int maxLength)
    {
        var url = Optional(value, fieldName, maxLength);
        if (url is null)
        {
            return null;
        }

        return Uri.TryCreate(url, UriKind.Absolute, out var uri)
            && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps)
            ? url
            : throw new DomainException($"{fieldName} must start with http:// or https://.");
    }

    /// <summary>An optional email address.</summary>
    public static string? OptionalEmail(string? value, string fieldName, int maxLength)
    {
        var email = Optional(value, fieldName, maxLength);
        if (email is null)
        {
            return null;
        }

        return MailAddress.TryCreate(email, out var parsed) && parsed.Address == email
            ? email
            : throw new DomainException($"{fieldName} is not a valid email address.");
    }

    /// <summary>A money amount that is zero or more. Returns it with 2 decimals.</summary>
    public static decimal Money(decimal value, string fieldName)
    {
        if (value < 0)
        {
            throw new DomainException($"{fieldName} cannot be negative.");
        }

        return value <= MaxMoney
            ? decimal.Round(value, 2)
            : throw new DomainException($"{fieldName} is too large.");
    }

    /// <summary>A day in a year that makes sense. A mistyped year like 0001 would break every calculation with it.</summary>
    public static DateOnly Day(DateOnly value, string fieldName) =>
        value.Year is >= MinYear and <= MaxYear
            ? value
            : throw new DomainException($"{fieldName} must be in a year from {MinYear} to {MaxYear}.");

    /// <summary>A value that must be one of the names in its enum.</summary>
    public static T Defined<T>(T value, string fieldName)
        where T : struct, Enum =>
        Enum.IsDefined(value) ? value : throw new DomainException($"{fieldName} is not valid.");
}
