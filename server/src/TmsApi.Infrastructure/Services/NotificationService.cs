namespace TmsApi.Infrastructure.Services;

using Microsoft.AspNetCore.Identity;
using TmsApi.Application.Common.Interfaces;
using TmsApi.Domain.Entities;
using TmsApi.Infrastructure.Identity;

public class NotificationService : INotificationService
{
    private readonly ITmsDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IRealtimeNotificationDispatcher _realtimeDispatcher;

    public NotificationService(
        ITmsDbContext context,
        UserManager<ApplicationUser> userManager,
        IRealtimeNotificationDispatcher realtimeDispatcher)
    {
        _context = context;
        _userManager = userManager;
        _realtimeDispatcher = realtimeDispatcher;
    }

    public async Task SendNotificationAsync(
        int recipientUserId,
        string title,
        string message,
        string type,
        CancellationToken cancellationToken = default)
    {
        await SendNotificationToUsersAsync(new[] { recipientUserId }, title, message, type, cancellationToken);
    }

    public async Task SendNotificationToUsersAsync(
        IEnumerable<int> recipientUserIds,
        string title,
        string message,
        string type,
        CancellationToken cancellationToken = default)
    {
        var userIds = recipientUserIds.Where(id => id > 0).Distinct().ToList();
        if (userIds.Count == 0) return;

        var notifications = userIds
            .Select(userId => new Notification(userId, title, message))
            .ToList();

        _context.Notifications.AddRange(notifications);
        await _context.SaveChangesAsync(cancellationToken);

        foreach (var notification in notifications)
        {
            var payload = new NotificationMessageDto(
                notification.Id,
                notification.UserId,
                notification.Title,
                notification.Message,
                string.IsNullOrWhiteSpace(type) ? "Info" : type,
                notification.IsRead,
                notification.CreatedAt);

            try
            {
                await _realtimeDispatcher.DispatchToUserAsync(notification.UserId, payload, cancellationToken);
            }
            catch
            {
                // Real-time dispatch is best-effort; persistent notification is already saved.
            }
        }
    }

    public async Task SendNotificationToRoleAsync(
        string roleName,
        string title,
        string message,
        string type,
        CancellationToken cancellationToken = default)
    {
        var usersInRole = await _userManager.GetUsersInRoleAsync(roleName);
        var activeUserIds = usersInRole
            .Where(u => u.IsActive && !u.IsDeleted)
            .Select(u => u.Id);

        await SendNotificationToUsersAsync(activeUserIds, title, message, type, cancellationToken);
    }
}
