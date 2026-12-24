using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace ApplyTrack.Infrastructure.Persistence.Repositories;

/// <summary>EF Core implementation of <see cref="INotificationRepository"/>.</summary>
internal sealed class NotificationRepository(AppDbContext dbContext) : INotificationRepository
{
    public Task<ReminderSettings?> FindSettingsAsync(Guid userId, CancellationToken cancellationToken = default) =>
        dbContext.ReminderSettings.SingleOrDefaultAsync(s => s.UserId == userId, cancellationToken);

    public async Task<IReadOnlySet<string>> ListReadKeysAsync(Guid userId, CancellationToken cancellationToken = default) =>
        await dbContext.ReadNotifications.Where(r => r.UserId == userId).Select(r => r.Key).ToHashSetAsync(cancellationToken);

    public Task RemoveReadBeforeAsync(Guid userId, DateTime beforeUtc, CancellationToken cancellationToken = default) =>
        dbContext.ReadNotifications.Where(r => r.UserId == userId && r.CreatedAtUtc < beforeUtc).ExecuteDeleteAsync(cancellationToken);

    public void Add(ReminderSettings settings) => dbContext.ReminderSettings.Add(settings);

    public void Add(ReadNotification read) => dbContext.ReadNotifications.Add(read);

    public Task SaveChangesAsync(CancellationToken cancellationToken = default) =>
        dbContext.SaveChangesAsync(cancellationToken);
}
