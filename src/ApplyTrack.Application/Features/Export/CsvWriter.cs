using System.Globalization;
using System.Text;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.Export;

/// <summary>Writes applications as a CSV file that Excel opens correctly, also with Bangla text.</summary>
public static class CsvWriter
{
    private static readonly char[] NeedsQuotes = [',', '"', '\r', '\n'];

    // A spreadsheet runs text that starts with one of these as a formula.
    private static readonly char[] FormulaStarts = ['=', '+', '-', '@', '\t', '\r'];

    /// <summary>The file content: UTF-8 with a byte order mark, which tells Excel the encoding.</summary>
    public static byte[] Write(IReadOnlyList<ExportColumn> columns, IEnumerable<JobApplication> applications)
    {
        var text = new StringBuilder();
        AppendRow(columns.Select(c => c.Header));
        foreach (var application in applications)
        {
            AppendRow(columns.Select(c => Cell(c.Value(application))));
        }

        return [.. Encoding.UTF8.Preamble, .. Encoding.UTF8.GetBytes(text.ToString())];

        void AppendRow(IEnumerable<string> cells) => text.AppendJoin(',', cells).Append("\r\n");
    }

    private static string Cell(object? value) => value switch
    {
        null => string.Empty,
        DateOnly date => date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
        decimal number => number.ToString("0.##", CultureInfo.InvariantCulture),
        _ => Text(value.ToString()!)
    };

    private static string Text(string value)
    {
        var safe = value.Length > 0 && FormulaStarts.Contains(value[0]) ? $"'{value}" : value;
        return safe.IndexOfAny(NeedsQuotes) < 0 ? safe : $"\"{safe.Replace("\"", "\"\"", StringComparison.Ordinal)}\"";
    }
}
