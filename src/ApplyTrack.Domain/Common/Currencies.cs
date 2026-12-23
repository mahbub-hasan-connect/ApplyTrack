namespace ApplyTrack.Domain.Common;

/// <summary>The currencies a salary can be entered in. Amounts are never converted.</summary>
public static class Currencies
{
    /// <summary>Used when nothing is chosen.</summary>
    public const string Default = "BDT";

    /// <summary>Every allowed currency code.</summary>
    public static readonly IReadOnlyList<string> All = ["BDT", "USD", "EUR", "GBP"];

    /// <summary>Returns the code when it is allowed; an empty value becomes the default.</summary>
    /// <exception cref="DomainException">When the currency is not in the list.</exception>
    public static string Check(string? code)
    {
        if (string.IsNullOrWhiteSpace(code))
        {
            return Default;
        }

        return All.Contains(code)
            ? code
            : throw new DomainException($"Currency must be one of {string.Join(", ", All)}.");
    }
}
