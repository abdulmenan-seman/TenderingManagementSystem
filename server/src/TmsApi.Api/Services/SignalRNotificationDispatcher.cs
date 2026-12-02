namespace TmsApi.Api.Services;

using Microsoft.AspNetCore.SignalR;
using TmsApi.Api.Hubs;
using TmsApi.Application.Common.Interfaces;

public class SignalRNotificationDispatcher : IRealtimeNotificationDispatcher
{
    private readonly IHubContext<NotificationHub> _hubContext;

    public SignalRNotificationDispatcher(IHubContext<NotificationHub> hubContext)
    {
        _hubContext = hubContext;
    }

    public Task DispatchToUserAsync(
        int userId,
        NotificationMessageDto notification,
        CancellationToken cancellationToken = default)
    {
        return _hubContext.Clients
            .Group($"user-{userId}")
            .SendAsync("ReceiveNotification", notification, cancellationToken);
    }
}
