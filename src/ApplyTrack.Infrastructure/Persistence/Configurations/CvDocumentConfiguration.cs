using System.Text.Json;
using System.Text.Json.Serialization;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace ApplyTrack.Infrastructure.Persistence.Configurations;

/// <summary>
/// Keeps the content of a CV as one JSON text. It is always read and saved as a whole, and a copy of it is a copy of a
/// CV. A field added later is simply empty in old rows.
/// </summary>
internal sealed class CvContentConverter() : ValueConverter<CvContent, string>(
    content => JsonSerializer.Serialize(content, Json),
    text => JsonSerializer.Deserialize<CvContent>(text, Json)!)
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };
}

/// <summary>Table setup for <see cref="CvProfile"/>: one row per user at most.</summary>
internal sealed class CvProfileConfiguration : IEntityTypeConfiguration<CvProfile>
{
    public void Configure(EntityTypeBuilder<CvProfile> builder)
    {
        builder.ToTable("CvProfiles");
        builder.Property(p => p.Content).HasConversion<CvContentConverter>();
        builder.HasIndex(p => p.UserId).IsUnique();
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(p => p.UserId).OnDelete(DeleteBehavior.Restrict);
    }
}

/// <summary>Table setup for <see cref="CvDocument"/>.</summary>
internal sealed class CvDocumentConfiguration : IEntityTypeConfiguration<CvDocument>
{
    public void Configure(EntityTypeBuilder<CvDocument> builder)
    {
        // The database itself refuses a CV that two places would share.
        builder.ToTable("CvDocuments", table => table.HasCheckConstraint(
            "CK_CvDocuments_OneOwner",
            "([CvVersionId] IS NULL AND [JobApplicationId] IS NOT NULL) OR ([CvVersionId] IS NOT NULL AND [JobApplicationId] IS NULL)"));

        builder.Property(d => d.Content).HasConversion<CvContentConverter>();
        builder.Property(d => d.StartedFrom).HasMaxLength(CvDocument.StartedFromMaxLength);
        builder.Ignore(d => d.WantsPhoto);

        builder.HasIndex(d => d.CvVersionId).IsUnique();
        builder.HasIndex(d => d.JobApplicationId).IsUnique();

        // A CV goes away with its version or application. The files are cleaned up by the service.
        builder.HasOne<CvVersion>().WithMany().HasForeignKey(d => d.CvVersionId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<JobApplication>().WithMany().HasForeignKey(d => d.JobApplicationId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<CvFile>().WithMany().HasForeignKey(d => d.FileId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<CvFile>().WithMany().HasForeignKey(d => d.PhotoFileId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(d => d.UserId).OnDelete(DeleteBehavior.Restrict);
    }
}

/// <summary>Table setup for <see cref="CvFile"/>. It has its own table, so reading a CV never loads the file.</summary>
internal sealed class CvFileConfiguration : IEntityTypeConfiguration<CvFile>
{
    public void Configure(EntityTypeBuilder<CvFile> builder)
    {
        builder.ToTable("CvFiles");
        builder.Property(f => f.Name).HasMaxLength(CvFile.NameMaxLength);
        builder.Property(f => f.ContentType).HasMaxLength(100);
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(f => f.UserId).OnDelete(DeleteBehavior.Restrict);
    }
}
