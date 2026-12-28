using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace ApplyTrack.Infrastructure.Persistence;

/// <summary>Recognises a save that failed only because another one was faster.</summary>
public static class DatabaseConflict
{
    private const int DuplicateInIndex = 2601;
    private const int DuplicateKey = 2627;
    private const int BrokenReference = 547;

    /// <summary>True when the row was changed or deleted meanwhile, or the other save already added the same thing.</summary>
    public static bool Is(Exception exception) =>
        exception is DbUpdateConcurrencyException
        || exception is DbUpdateException { InnerException: SqlException { Number: DuplicateInIndex or DuplicateKey or BrokenReference } };
}
