using ApplyTrack.Application.Common;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.Export;

/// <summary>A file to download.</summary>
/// <param name="Content">The bytes.</param>
/// <param name="ContentType">Its media type.</param>
/// <param name="FileName">Suggested name.</param>
public sealed record ExportFile(byte[] Content, string ContentType, string FileName);

/// <summary>Exports the applications list with the same search, filters and sort, without pages.</summary>
/// <param name="applications">Stored applications.</param>
/// <param name="cvVersions">Stored CV versions, for their names.</param>
/// <param name="excelWriter">Writes the workbook.</param>
/// <param name="timeProvider">Source of the current time, for the file name.</param>
public sealed class ExportService(
    IJobApplicationRepository applications,
    ICvVersionRepository cvVersions,
    IExcelWriter excelWriter,
    TimeProvider timeProvider)
{
    /// <summary>The list as an Excel workbook.</summary>
    public async Task<ExportFile> ToExcelAsync(Guid userId, ApplicationListQuery query, CancellationToken cancellationToken = default)
    {
        var (columns, rows) = await ReadAsync(userId, query, cancellationToken);
        return new ExportFile(
            excelWriter.Write(columns, rows),
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            FileName("xlsx"));
    }

    /// <summary>The list as a CSV file.</summary>
    public async Task<ExportFile> ToCsvAsync(Guid userId, ApplicationListQuery query, CancellationToken cancellationToken = default)
    {
        var (columns, rows) = await ReadAsync(userId, query, cancellationToken);
        return new ExportFile(CsvWriter.Write(columns, rows), "text/csv; charset=utf-8", FileName("csv"));
    }

    private async Task<(IReadOnlyList<ExportColumn> Columns, IReadOnlyList<JobApplication> Rows)> ReadAsync(
        Guid userId,
        ApplicationListQuery query,
        CancellationToken cancellationToken)
    {
        var names = (await cvVersions.ListAsync(userId, cancellationToken)).ToDictionary(c => c.Id, c => c.Name);
        return (ExportColumns.For(names), await applications.ListMatchingAsync(userId, query, cancellationToken));
    }

    private string FileName(string extension) => $"applytrack-applications-{LocalTime.Today(timeProvider):yyyy-MM-dd}.{extension}";
}
