using ApplyTrack.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ApplyTrack.Infrastructure.Persistence.Configurations;

/// <summary>Table setup for <see cref="Interview"/>.</summary>
internal sealed class InterviewConfiguration : IEntityTypeConfiguration<Interview>
{
    public void Configure(EntityTypeBuilder<Interview> builder)
    {
        builder.ToTable("Interviews");

        builder.Property(i => i.Round).HasConversion<string>().HasMaxLength(20);
        builder.Property(i => i.Mode).HasConversion<string>().HasMaxLength(20);
        builder.Property(i => i.Status).HasConversion<string>().HasMaxLength(20);
        builder.Property(i => i.MeetingUrl).HasMaxLength(Interview.UrlMaxLength);
        builder.Property(i => i.Location).HasMaxLength(Interview.LocationMaxLength);
        builder.Property(i => i.PrepNotes).HasMaxLength(Interview.NotesMaxLength);
        builder.Property(i => i.LikelyQuestions).HasMaxLength(Interview.NotesMaxLength);
        builder.Property(i => i.ResultNotes).HasMaxLength(Interview.ResultMaxLength);
    }
}
