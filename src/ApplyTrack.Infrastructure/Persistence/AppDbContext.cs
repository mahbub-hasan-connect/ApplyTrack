using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace ApplyTrack.Infrastructure.Persistence;

/// <summary>The EF Core database context: the gateway between the entities and SQL Server.</summary>
/// <param name="options">Connection and provider settings, supplied by dependency injection.</param>
/// <param name="timeProvider">Source of the current time; replaceable in tests.</param>
public sealed class AppDbContext(DbContextOptions<AppDbContext> options, TimeProvider timeProvider)
    : IdentityUserContext<ApplicationUser, Guid>(options)
{
    /// <summary>All applications of all users.</summary>
    public DbSet<JobApplication> JobApplications => Set<JobApplication>();

    /// <summary>All CV versions of all users.</summary>
    public DbSet<CvVersion> CvVersions => Set<CvVersion>();

    /// <summary>The profiles ("My Profile") of all users.</summary>
    public DbSet<CvProfile> CvProfiles => Set<CvProfile>();

    /// <summary>The CVs of all versions and applications of all users.</summary>
    public DbSet<CvDocument> CvDocuments => Set<CvDocument>();

    /// <summary>The CV files of all users.</summary>
    public DbSet<CvFile> CvFiles => Set<CvFile>();

    /// <summary>All interviews of all users.</summary>
    public DbSet<Interview> Interviews => Set<Interview>();

    /// <summary>All follow-ups of all users.</summary>
    public DbSet<FollowUp> FollowUps => Set<FollowUp>();

    /// <summary>All STAR stories of all users.</summary>
    public DbSet<StarStory> StarStories => Set<StarStory>();

    /// <summary>The reminder settings of all users who changed them.</summary>
    public DbSet<ReminderSettings> ReminderSettings => Set<ReminderSettings>();

    /// <summary>Which notifications were read, of all users.</summary>
    public DbSet<ReadNotification> ReadNotifications => Set<ReadNotification>();

    /// <summary>The profile photos of all users.</summary>
    public DbSet<UserPhoto> UserPhotos => Set<UserPhoto>();

    /// <inheritdoc />
    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        ApplyTimestamps();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    /// <inheritdoc />
    public override Task<int> SaveChangesAsync(
        bool acceptAllChangesOnSuccess,
        CancellationToken cancellationToken = default)
    {
        ApplyTimestamps();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    /// <inheritdoc />
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Sets up ASP.NET Identity's own tables first.
        base.OnModelCreating(modelBuilder);

        // Picks up every IEntityTypeConfiguration class (see the Configurations folder).
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

        // Why: entities create their own Guid ids in code. Telling EF the database never
        // generates them lets EF recognise new child entities as inserts instead of updates.
        var entityTypes = modelBuilder.Model.GetEntityTypes()
            .Where(t => typeof(BaseEntity).IsAssignableFrom(t.ClrType));

        foreach (var entityType in entityTypes)
        {
            modelBuilder.Entity(entityType.ClrType)
                .Property(nameof(BaseEntity.Id))
                .ValueGeneratedNever();

            // Of two saves at the same moment only the first one counts. The second one fails instead of undoing it.
            // Settings are single switches where the last press should win, so they are left out.
            modelBuilder.Entity(entityType.ClrType)
                .Property(nameof(BaseEntity.UpdatedAtUtc))
                .IsConcurrencyToken(entityType.ClrType != typeof(ReminderSettings));
        }
    }

    /// <inheritdoc />
    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        // Money: up to 10 digits before the point and 2 after.
        configurationBuilder.Properties<decimal>().HavePrecision(12, 2);

        // SQL Server does not remember that a time is UTC, so say it again when reading.
        // Without this the JSON would have no "Z" and browsers would read it as local time.
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
    }

    /// <summary>Fills in CreatedAtUtc and UpdatedAtUtc, so business code never has to.</summary>
    private void ApplyTimestamps()
    {
        var nowUtc = timeProvider.GetUtcNow().UtcDateTime;

        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Property(e => e.CreatedAtUtc).CurrentValue = nowUtc;
                entry.Property(e => e.UpdatedAtUtc).CurrentValue = nowUtc;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Property(e => e.UpdatedAtUtc).CurrentValue = nowUtc;
            }
        }
    }
}
