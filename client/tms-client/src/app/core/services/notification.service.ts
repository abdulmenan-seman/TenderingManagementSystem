import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import * as signalR from '@microsoft/signalr';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth';
import { AppNotification, NotificationsResponse } from '../models/notification.model';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  private readonly apiBase = environment.apiUrl?.replace(/\/$/, '') || 'http://localhost:5293/api/v1';
  private readonly notificationsUrl = `${this.apiBase}/notifications`;
  private readonly hubUrl = `${this.apiBase.replace(/\/api\/v1$/, '')}/hubs/notifications`;

  private hubConnection: signalR.HubConnection | null = null;
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  readonly notifications = signal<AppNotification[]>([]);
  readonly isLoading = signal(false);
  readonly isConnected = signal(false);
  readonly latestToast = signal<AppNotification | null>(null);

  readonly unreadCount = computed(
    () => this.notifications().filter((item) => !item.isRead).length
  );

  constructor() {
    effect(() => {
      const authenticated = this.authService.isAuthenticated();
      if (authenticated) {
        this.loadNotifications();
        void this.startConnection();
      } else {
        void this.stopConnection();
        this.notifications.set([]);
        this.latestToast.set(null);
      }
    });
  }

  loadNotifications(): void {
    this.isLoading.set(true);
    this.http.get<NotificationsResponse>(`${this.notificationsUrl}?take=25`).subscribe({
      next: (res) => {
        this.notifications.set(res.items ?? []);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  markAsRead(id: number): void {
    const target = this.notifications().find((item) => item.id === id);
    if (!target || target.isRead) return;

    this.notifications.update((items) =>
      items.map((item) => (item.id === id ? { ...item, isRead: true } : item))
    );

    this.http.patch<void>(`${this.notificationsUrl}/${id}/read`, {}).subscribe({
      error: () => {
        this.notifications.update((items) =>
          items.map((item) => (item.id === id ? { ...item, isRead: false } : item))
        );
      }
    });
  }

  markAllAsRead(): void {
    if (this.unreadCount() === 0) return;

    const previous = this.notifications();
    this.notifications.update((items) => items.map((item) => ({ ...item, isRead: true })));

    this.http.post<void>(`${this.notificationsUrl}/read-all`, {}).subscribe({
      error: () => this.notifications.set(previous)
    });
  }

  dismissToast(): void {
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
    this.latestToast.set(null);
  }

  private async startConnection(): Promise<void> {
    if (
      this.hubConnection &&
      (this.hubConnection.state === signalR.HubConnectionState.Connected ||
        this.hubConnection.state === signalR.HubConnectionState.Connecting)
    ) {
      return;
    }

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(this.hubUrl, {
        accessTokenFactory: () => this.authService.getAccessToken() ?? '',
        withCredentials: true
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    connection.on('ReceiveNotification', (notification: AppNotification) => {
      this.notifications.update((items) => {
        const filtered = items.filter((existing) => existing.id !== notification.id);
        return [notification, ...filtered].slice(0, 50);
      });
      this.showToast(notification);
    });

    connection.onreconnected(() => this.isConnected.set(true));
    connection.onreconnecting(() => this.isConnected.set(false));
    connection.onclose(() => this.isConnected.set(false));

    this.hubConnection = connection;

    try {
      await connection.start();
      this.isConnected.set(true);
    } catch {
      this.isConnected.set(false);
    }
  }

  private async stopConnection(): Promise<void> {
    if (!this.hubConnection) return;
    const connection = this.hubConnection;
    this.hubConnection = null;
    this.isConnected.set(false);
    try {
      await connection.stop();
    } catch {
      // Ignore disconnect errors on logout
    }
  }

  private showToast(notification: AppNotification): void {
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
    }
    this.latestToast.set(notification);
    this.toastTimeout = setTimeout(() => {
      this.latestToast.set(null);
      this.toastTimeout = null;
    }, 6000);
  }
}
