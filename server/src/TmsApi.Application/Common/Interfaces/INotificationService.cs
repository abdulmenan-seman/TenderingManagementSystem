namespace TmsApi.Application.Common.Interfaces;

public record NotificationMessageDto(
    int Id,
    int UserId,
    string Title,
    string Message,
    string Type,
    bool IsRead,
    DateTime CreatedAt);

public interface IRealtimeNotificationDispatcher
{
    Task DispatchToUserAsync(int userId, NotificationMessageDto notification, CancellationToken cancellationToken = default);
}

/// <summary>
/// Contract for sending cross-channel notifications (persistent in-app + SignalR real-time).
/// </summary>
public interface INotificationService
{
    Task SendNotificationAsync(int recipientUserId, string title, string message, string type, CancellationToken cancellationToken = default);
    Task SendNotificationToUsersAsync(IEnumerable<int> recipientUserIds, string title, string message, string type, CancellationToken cancellationToken = default);
    Task SendNotificationToRoleAsync(string roleName, string title, string message, string type, CancellationToken cancellationToken = default);
}
