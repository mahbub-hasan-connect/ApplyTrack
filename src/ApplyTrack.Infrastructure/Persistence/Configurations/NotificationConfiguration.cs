using ApplyTrack.Domain.Entities;
using ApplyTrack.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ApplyTrack.Infrastructure.Persistence.Configurations;

/// <summary>Table setup for <see cref="ReminderSettings"/>: one row per user at most.</summary>
internal sealed class ReminderSettingsConfiguration : IEntityTypeConfiguration<ReminderSettings>
{
    public void Configure(EntityTypeBuilder<ReminderSettings> builder)
    {
        builder.ToTable("ReminderSettings");
        builder.HasIndex(s => s.UserId).IsUnique();
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(s => s.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}

/// <summary>Table setup for <see cref="ReadNotification"/>.</summary>
internal sealed class ReadNotificationConfiguration : IEntityTypeConfiguration<ReadNotification>
{
    public void Configure(EntityTypeBuilder<ReadNotification> builder)
    {
        builder.ToTable("ReadNotifications");
        builder.Property(r => r.Key).HasMaxLength(ReadNotification.KeyMaxLength);
        builder.HasIndex(r => new { r.UserId, r.Key }).IsUnique();
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}

/// <summary>Table setup for <see cref="UserPhoto"/>: one row per user at most.</summary>
internal sealed class UserPhotoConfiguration : IEntityTypeConfiguration<UserPhoto>
{
    public void Configure(EntityTypeBuilder<UserPhoto> builder)
    {
        builder.ToTable("UserPhotos");
        builder.HasKey(p => p.UserId);
        builder.Property(p => p.ContentType).HasMaxLength(20);
        builder.HasOne<ApplicationUser>().WithOne().HasForeignKey<UserPhoto>(p => p.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}
