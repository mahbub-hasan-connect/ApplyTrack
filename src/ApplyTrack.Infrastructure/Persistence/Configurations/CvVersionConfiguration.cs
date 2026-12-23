using ApplyTrack.Domain.Entities;
using ApplyTrack.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ApplyTrack.Infrastructure.Persistence.Configurations;

/// <summary>Table setup for <see cref="CvVersion"/>.</summary>
internal sealed class CvVersionConfiguration : IEntityTypeConfiguration<CvVersion>
{
    public void Configure(EntityTypeBuilder<CvVersion> builder)
    {
        builder.ToTable("CvVersions");

        builder.Property(c => c.Name).HasMaxLength(CvVersion.NameMaxLength);
        builder.Property(c => c.Note).HasMaxLength(CvVersion.NoteMaxLength);

        // SQL Server compares text without case by default, so "CV v1" and "cv V1" count as the same.
        builder.HasIndex(c => new { c.UserId, c.Name }).IsUnique();

        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(c => c.UserId).OnDelete(DeleteBehavior.Restrict);
    }
}
