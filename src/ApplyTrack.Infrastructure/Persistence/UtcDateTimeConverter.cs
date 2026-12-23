using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace ApplyTrack.Infrastructure.Persistence;

/// <summary>Marks every time read from the database as UTC.</summary>
internal sealed class UtcDateTimeConverter()
    : ValueConverter<DateTime, DateTime>(
        value => value,
        value => DateTime.SpecifyKind(value, DateTimeKind.Utc));
