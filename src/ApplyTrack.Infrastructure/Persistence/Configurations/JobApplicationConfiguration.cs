using ApplyTrack.Domain.Entities;
using ApplyTrack.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ApplyTrack.Infrastructure.Persistence.Configurations;

/// <summary>Table setup for <see cref="JobApplication"/>.</summary>
internal sealed class JobApplicationConfiguration : IEntityTypeConfiguration<JobApplication>
{
    public void Configure(EntityTypeBuilder<JobApplication> builder)
    {
        builder.ToTable("JobApplications");

        builder.Property(a => a.Company).HasMaxLength(JobApplication.NameMaxLength);
        builder.Property(a => a.Role).HasMaxLength(JobApplication.NameMaxLength);
        builder.Property(a => a.JobUrl).HasMaxLength(JobApplication.UrlMaxLength);
        builder.Property(a => a.Location).HasMaxLength(JobApplication.NameMaxLength);
        builder.Property(a => a.JobType).HasConversion<string>().HasMaxLength(20);
        builder.Property(a => a.WorkModel).HasConversion<string>().HasMaxLength(20);
        builder.Property(a => a.RoleArea).HasConversion<string>().HasMaxLength(20);
        builder.Property(a => a.Currency).HasMaxLength(3).IsFixedLength().IsUnicode(false);
        builder.Property(a => a.Source).HasConversion<string>().HasMaxLength(20);
        builder.Property(a => a.Status).HasConversion<string>().HasMaxLength(20);
        builder.Property(a => a.Notes).HasMaxLength(JobApplication.NotesMaxLength);
        builder.Property(a => a.RecruiterName).HasMaxLength(JobApplication.NameMaxLength);
        builder.Property(a => a.RecruiterEmail).HasMaxLength(JobApplication.EmailMaxLength);
        builder.Property(a => a.RecruiterPhone).HasMaxLength(JobApplication.PhoneMaxLength);
        builder.Property(a => a.RecruiterLinkedIn).HasMaxLength(JobApplication.UrlMaxLength);

        // The timeline is stored in its own table and deleted with the application.
        builder.HasMany<StatusChange>("_timeline")
            .WithOne()
            .HasForeignKey(c => c.JobApplicationId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.Ignore(a => a.Timeline);
        builder.Ignore(a => a.SentChangeId);

        builder.HasMany<Interview>("_interviews")
            .WithOne()
            .HasForeignKey(i => i.JobApplicationId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.Ignore(a => a.Interviews);

        builder.HasMany<FollowUp>("_followUps")
            .WithOne()
            .HasForeignKey(f => f.JobApplicationId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.Ignore(a => a.FollowUps);

        builder.HasOne(a => a.Offer)
            .WithOne()
            .HasForeignKey<Offer>(o => o.JobApplicationId)
            .OnDelete(DeleteBehavior.Cascade);

        // Every list is "this user's applications", by status or by apply date.
        builder.HasIndex(a => new { a.UserId, a.Status });
        builder.HasIndex(a => new { a.UserId, a.AppliedOn });

        // Why Restrict: SQL Server refuses more than one cascade path into a table (error 1785).
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(a => a.UserId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<CvVersion>().WithMany().HasForeignKey(a => a.CvVersionId).OnDelete(DeleteBehavior.Restrict);
    }
}
