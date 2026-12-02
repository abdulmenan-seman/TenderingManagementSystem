import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [CommonModule, DatePipe, MatIconModule],
  template: `
    <div class="relative">
      <button
        type="button"
        (click)="toggleOpen()"
        aria-label="Notifications"
        class="relative inline-flex items-center gap-2 rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-200/70 transition-colors">
        <div class="relative">
          <mat-icon class="text-slate-600">notifications</mat-icon>
          @if (notificationService.unreadCount() > 0) {
            <span class="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shadow">
              {{ notificationService.unreadCount() > 99 ? '99+' : notificationService.unreadCount() }}
            </span>
          }
        </div>
        <span class="hidden sm:inline font-semibold text-sm">Notifications</span>
      </button>

      @if (isOpen()) {
        <div class="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-2xl z-50 overflow-hidden">
          <div class="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50">
            <div class="flex items-center gap-2">
              <span class="font-bold text-sm text-[#1b4380]">Notifications</span>
              <span
                [class]="notificationService.isConnected() ? 'bg-emerald-500' : 'bg-slate-300'"
                [title]="notificationService.isConnected() ? 'Live updates connected' : 'Offline'"
                class="w-2 h-2 rounded-full inline-block"></span>
            </div>
            @if (notificationService.unreadCount() > 0) {
              <button
                type="button"
                (click)="notificationService.markAllAsRead()"
                class="text-xs font-semibold text-blue-700 hover:underline">
                Mark all read
              </button>
            }
          </div>

          <div class="max-h-96 overflow-y-auto divide-y divide-slate-100">
            @if (notificationService.isLoading()) {
              <div class="p-6 text-center text-xs text-slate-400">Loading notifications...</div>
            } @else {
              @for (item of notificationService.notifications(); track item.id) {
                <button
                  type="button"
                  (click)="notificationService.markAsRead(item.id)"
                  [class.bg-blue-50/40]="!item.isRead"
                  class="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-3">
                  <span
                    [class]="item.isRead ? 'bg-slate-200' : 'bg-emerald-500'"
                    class="w-2 h-2 rounded-full mt-1.5 shrink-0"></span>
                  <div class="min-w-0 flex-1">
                    <p class="text-xs font-bold text-[#1b4380] truncate">{{ item.title }}</p>
                    <p class="text-xs text-slate-600 mt-0.5 leading-relaxed">{{ item.message }}</p>
                    <p class="text-[10px] text-slate-400 mt-1">{{ item.createdAt | date:'short' }}</p>
                  </div>
                </button>
              } @empty {
                <div class="p-8 text-center text-xs text-slate-400">
                  No notifications yet.
                </div>
              }
            }
          </div>
        </div>
      }
    </div>

    <!-- Real-time SignalR Toast -->
    @if (notificationService.latestToast(); as toast) {
      <div class="fixed bottom-5 right-5 z-[90] max-w-sm w-full bg-white border border-emerald-200 rounded-2xl shadow-2xl p-4 flex items-start gap-3">
        <div class="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
          <mat-icon class="!w-5 !h-5 !text-xl">notifications_active</mat-icon>
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-bold text-[#1b4380]">{{ toast.title }}</p>
          <p class="text-xs text-slate-600 mt-0.5">{{ toast.message }}</p>
        </div>
        <button
          type="button"
          (click)="notificationService.dismissToast()"
          aria-label="Dismiss notification"
          class="text-slate-400 hover:text-slate-600">
          <mat-icon class="!w-4 !h-4 !text-base">close</mat-icon>
        </button>
      </div>
    }
  `
})
export class NotificationBellComponent {
  readonly notificationService = inject(NotificationService);
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  readonly isOpen = signal(false);

  toggleOpen(): void {
    this.isOpen.update((open) => !open);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (!this.isOpen()) return;
    if (!this.elementRef.nativeElement.contains(event.target as Node)) {
      this.isOpen.set(false);
    }
  }
}
