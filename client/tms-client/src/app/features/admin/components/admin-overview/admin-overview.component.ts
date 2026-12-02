import { Component, OnInit, effect, inject } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { UserManagementService } from '../../../../core/services/user-management';
import { AuthService } from '../../../../core/services/auth';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-admin-overview',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, CurrencyPipe, DatePipe],
  template: `
    <div class="space-y-6">
      <!-- Welcome Banner -->
      <section class="rounded-2xl bg-gradient-to-r from-[#1b4380] to-indigo-900 text-white p-6 sm:p-8 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div class="space-y-1.5">
          <p class="text-xs font-bold uppercase tracking-widest text-emerald-300">System Administration</p>
          <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome, {{ authService.currentUser()?.fullName || 'System Administrator' }}
          </h2>
          <p class="text-xs sm:text-sm text-blue-100 max-w-xl">
            Monitor platform users, oversee tenders and bids, and inspect live security audit events.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3 shrink-0">
          <a
            routerLink="/dashboard/admin/users"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors">
            <mat-icon class="!w-4 !h-4 !text-base">group</mat-icon>
            <span>Manage Users</span>
          </a>
          <a
            routerLink="/dashboard/admin/tenders"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-semibold transition-colors">
            <mat-icon class="!w-4 !h-4 !text-base">gavel</mat-icon>
            <span>View Tenders</span>
          </a>
        </div>
      </section>

      @if (userService.overview(); as stats) {
        <!-- Primary KPI Cards -->
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
            <div>
              <p class="text-xs font-semibold uppercase text-slate-400">Total Users</p>
              <p class="text-2xl font-extrabold text-[#1b4380] mt-1">{{ stats.totalUsers }}</p>
              <p class="text-[11px] text-slate-500 mt-0.5">{{ stats.activeUsers }} Active · {{ stats.inactiveUsers }} Disabled</p>
            </div>
            <div class="w-11 h-11 rounded-xl bg-blue-50 text-[#1b4380] flex items-center justify-center">
              <mat-icon>group</mat-icon>
            </div>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
            <div>
              <p class="text-xs font-semibold uppercase text-slate-400">Total Tenders</p>
              <p class="text-2xl font-extrabold text-emerald-700 mt-1">{{ stats.totalTenders }}</p>
              <p class="text-[11px] text-slate-500 mt-0.5">{{ stats.publishedTenders }} Published · {{ stats.awardedTenders }} Awarded</p>
            </div>
            <div class="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <mat-icon>assignment</mat-icon>
            </div>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
            <div>
              <p class="text-xs font-semibold uppercase text-slate-400">Submitted Bids</p>
              <p class="text-2xl font-extrabold text-sky-700 mt-1">{{ stats.totalBids }}</p>
              <p class="text-[11px] text-slate-500 mt-0.5">{{ stats.underEvaluationTenders }} Under Evaluation</p>
            </div>
            <div class="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <mat-icon>visibility</mat-icon>
            </div>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
            <div>
              <p class="text-xs font-semibold uppercase text-slate-400">Tender Portfolio</p>
              <p class="text-2xl font-extrabold text-indigo-700 mt-1">{{ stats.totalEstimatedBudget | currency:'USD':'symbol':'1.0-0' }}</p>
              <p class="text-[11px] text-slate-500 mt-0.5">{{ stats.totalAuditLogs }} Audit Logs</p>
            </div>
            <div class="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <mat-icon>security</mat-icon>
            </div>
          </div>
        </section>

        <!-- Role Distribution & Recent Audit Logs -->
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div class="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 class="font-bold text-[#1b4380] text-base">Accounts by Role</h3>
            <div class="space-y-3 text-sm">
              <div class="flex justify-between items-center p-3 rounded-xl bg-slate-50">
                <span class="font-semibold text-slate-700">Administrators</span>
                <span class="font-extrabold text-[#1b4380]">{{ stats.adminCount }}</span>
              </div>
              <div class="flex justify-between items-center p-3 rounded-xl bg-slate-50">
                <span class="font-semibold text-slate-700">Procurement Officers</span>
                <span class="font-extrabold text-blue-700">{{ stats.officerCount }}</span>
              </div>
              <div class="flex justify-between items-center p-3 rounded-xl bg-slate-50">
                <span class="font-semibold text-slate-700">Evaluators</span>
                <span class="font-extrabold text-indigo-700">{{ stats.evaluatorCount }}</span>
              </div>
              <div class="flex justify-between items-center p-3 rounded-xl bg-slate-50">
                <span class="font-semibold text-slate-700">Registered Bidders</span>
                <span class="font-extrabold text-emerald-700">{{ stats.bidderCount }}</span>
              </div>
            </div>
          </div>

          <div class="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 class="font-bold text-[#1b4380] text-base">Recent Security &amp; Audit Events</h3>
                <p class="text-xs text-slate-500">Latest authentication and staff administration events</p>
              </div>
              <a routerLink="/dashboard/admin/users" class="text-xs font-semibold text-blue-700 hover:underline">
                Full directory
              </a>
            </div>

            <div class="divide-y divide-slate-100">
              @for (log of stats.recentLogs; track log.id) {
                <div class="px-6 py-3.5 flex items-center justify-between gap-4 text-xs">
                  <div class="min-w-0">
                    <p class="font-bold text-slate-800 truncate">
                      {{ log.action }} · <span class="text-slate-500 font-medium">{{ log.userEmail }}</span>
                    </p>
                    <p class="text-[11px] text-slate-400">IP: {{ log.ipAddress }} · {{ log.timestamp | date:'medium' }}</p>
                  </div>
                  <span
                    [ngClass]="log.isSuccess ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'"
                    class="px-2.5 py-0.5 rounded-full font-semibold border shrink-0">
                    {{ log.isSuccess ? 'Recorded' : 'Failed' }}
                  </span>
                </div>
              } @empty {
                <div class="p-8 text-center text-xs text-slate-400">No audit events recorded yet.</div>
              }
            </div>
          </div>
        </section>
      } @else if (userService.loadingOverview()) {
        <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
          Loading system overview...
        </div>
      }
    </div>
  `
})
export class AdminOverviewComponent implements OnInit {
  readonly userService = inject(UserManagementService);
  readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  constructor() {
    effect(() => {
      const toast = this.notificationService.latestToast();
      if (toast) {
        this.userService.getSystemOverview().subscribe();
      }
    });
  }

  ngOnInit(): void {
    this.userService.getSystemOverview().subscribe();
  }
}
