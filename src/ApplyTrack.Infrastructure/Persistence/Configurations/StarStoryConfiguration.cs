using ApplyTrack.Domain.Entities;
using ApplyTrack.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ApplyTrack.Infrastructure.Persistence.Configurations;

/// <summary>Table setup for <see cref="StarStory"/>.</summary>
internal sealed class StarStoryConfiguration : IEntityTypeConfiguration<StarStory>
{
    public void Configure(EntityTypeBuilder<StarStory> builder)
    {
        builder.ToTable("StarStories");

        builder.Property(s => s.Title).HasMaxLength(StarStory.TitleMaxLength);
        builder.Property(s => s.Situation).HasMaxLength(StarStory.PartMaxLength);
        builder.Property(s => s.Task).HasMaxLength(StarStory.PartMaxLength);
        builder.Property(s => s.Action).HasMaxLength(StarStory.PartMaxLength);
        builder.Property(s => s.Result).HasMaxLength(StarStory.PartMaxLength);

        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(s => s.UserId).OnDelete(DeleteBehavior.Restrict);
    }
}
