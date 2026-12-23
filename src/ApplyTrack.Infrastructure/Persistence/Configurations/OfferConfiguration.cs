using ApplyTrack.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ApplyTrack.Infrastructure.Persistence.Configurations;

/// <summary>Table setup for <see cref="Offer"/>.</summary>
internal sealed class OfferConfiguration : IEntityTypeConfiguration<Offer>
{
    public void Configure(EntityTypeBuilder<Offer> builder)
    {
        builder.ToTable("Offers");

        builder.Property(o => o.Currency).HasMaxLength(3).IsFixedLength().IsUnicode(false);
        builder.Property(o => o.Answer).HasConversion<string>().HasMaxLength(20);
        builder.Property(o => o.Pros).HasMaxLength(Offer.TextMaxLength);
        builder.Property(o => o.Cons).HasMaxLength(Offer.TextMaxLength);
    }
}
