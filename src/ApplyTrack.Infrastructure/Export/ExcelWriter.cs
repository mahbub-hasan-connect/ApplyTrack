using ApplyTrack.Application.Common;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Application.Features.Export;
using ApplyTrack.Domain.Entities;
using ClosedXML.Excel;

namespace ApplyTrack.Infrastructure.Export;

/// <summary>ClosedXML implementation of <see cref="IExcelWriter"/>.</summary>
internal sealed class ExcelWriter : IExcelWriter
{
    private const string DateFormat = "d mmm yyyy";
    private const string TimeFormat = "h:mm AM/PM";
    private const int MaxColumnWidth = 50;

    public byte[] Write(IReadOnlyList<ExportColumn> columns, IReadOnlyList<JobApplication> applications)
    {
        using var workbook = new XLWorkbook();

        AddSheet(workbook, "Applications", columns.Select(c => c.Header).ToList(), applications.Select(a => columns.Select(c => c.Value(a))));

        var interviews =
            from application in applications
            from interview in application.Interviews
            let start = LocalTime.ToLocal(interview.StartsAtUtc)
            select new object?[]
            {
                application.Company, application.Role, interview.Round.Label(), DateOnly.FromDateTime(start), start.TimeOfDay,
                interview.Mode.ToString(), interview.MeetingUrl, interview.Status.ToString()
            };
        AddSheet(workbook, "Interviews", ["Company", "Role", "Round", "Date", "Time", "Mode", "Link", "Status"], interviews);

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return stream.ToArray();
    }

    private static void AddSheet(XLWorkbook workbook, string name, IReadOnlyList<string> headers, IEnumerable<IEnumerable<object?>> rows)
    {
        var sheet = workbook.AddWorksheet(name);
        for (var i = 0; i < headers.Count; i++)
        {
            sheet.Cell(1, i + 1).Value = headers[i];
        }

        var rowNumber = 1;
        foreach (var row in rows)
        {
            rowNumber++;
            var columnNumber = 0;
            foreach (var value in row)
            {
                columnNumber++;
                SetValue(sheet.Cell(rowNumber, columnNumber), value);
            }
        }

        sheet.Row(1).Style.Font.Bold = true;
        sheet.SheetView.FreezeRows(1);
        sheet.Range(1, 1, rowNumber, headers.Count).SetAutoFilter();
        sheet.Columns(1, headers.Count).AdjustToContents(1, rowNumber, 0, MaxColumnWidth);
    }

    private static void SetValue(IXLCell cell, object? value)
    {
        switch (value)
        {
            case null:
                break;
            case DateOnly date:
                cell.Value = date.ToDateTime(TimeOnly.MinValue);
                cell.Style.DateFormat.Format = DateFormat;
                break;
            case TimeSpan time:
                cell.Value = time;
                cell.Style.DateFormat.Format = TimeFormat;
                break;
            case decimal number:
                cell.Value = number;
                break;
            default:
                // Set as text, so "=1+1" typed by the user stays text and is never run as a formula.
                cell.SetValue(value.ToString());
                break;
        }
    }
}
