using ApplyTrack.Application.Features.Export;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Common.Interfaces;

/// <summary>Writes applications as an Excel workbook.</summary>
public interface IExcelWriter
{
    /// <summary>The .xlsx content: a sheet with the applications and one with their interviews.</summary>
    byte[] Write(IReadOnlyList<ExportColumn> columns, IReadOnlyList<JobApplication> applications);
}
