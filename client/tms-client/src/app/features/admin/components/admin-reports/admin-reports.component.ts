import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { UserManagementService } from '../../../../core/services/user-management';
import { TenderService } from '../../../../core/services/tender.service';

@Component({
  selector: 'app-admin-reports',
  standalone: true,
  imports: [CommonModule, MatIconModule, CurrencyPipe],
  template: `
    <div class="space-y-6">
      <header class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-[#1b4380]">System Governance Reports</h1>
          <p class="text-xs sm:text-sm text-slate-500">Platform-wide metrics across user accounts, tenders, bids, and audit logs.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            (click)="exportUsersCsv()"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1b4380] hover:bg-blue-900 text-white text-xs font-semibold">
            <mat-icon class="!w-4 !h-4 !text-base">download</mat-icon>
            <span>Export Users CSV</span>
          </button>
          <button
            type="button"
            (click)="exportTendersCsv()"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">
            <mat-icon class="!w-4 !h-4 !text-base">download</mat-icon>
            <span>Export Tenders CSV</span>
          </button>
        </div>
      </header>

      @if (userService.overview(); as stats) {
        <section class="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-2.5 text-sm">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-400">User Base</h2>
            <div class="flex justify-between"><span>Total Users</span><strong>{{ stats.totalUsers }}</strong></div>
            <div class="flex justify-between"><span>Active</span><strong class="text-emerald-700">{{ stats.activeUsers }}</strong></div>
            <div class="flex justify-between"><span>Disabled</span><strong class="text-rose-700">{{ stats.inactiveUsers }}</strong></div>
            <div class="flex justify-between"><span>Registered Bidders</span><strong class="text-blue-700">{{ stats.bidderCount }}</strong></div>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-2.5 text-sm">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-400">Procurement Volume</h2>
            <div class="flex justify-between"><span>Total Tenders</span><strong>{{ stats.totalTenders }}</strong></div>
            <div class="flex justify-between"><span>Published</span><strong class="text-emerald-700">{{ stats.publishedTenders }}</strong></div>
            <div class="flex justify-between"><span>Under Evaluation</span><strong class="text-amber-700">{{ stats.underEvaluationTenders }}</strong></div>
            <div class="flex justify-between"><span>Awarded</span><strong class="text-purple-700">{{ stats.awardedTenders }}</strong></div>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-2.5 text-sm">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-400">Activity &amp; Value</h2>
            <div class="flex justify-between"><span>Total Bids</span><strong>{{ stats.totalBids }}</strong></div>
            <div class="flex justify-between"><span>Audit Events</span><strong>{{ stats.totalAuditLogs }}</strong></div>
            <div class="pt-2 border-t border-slate-100">
              <span class="block text-xs text-slate-400">Total Tender Budget</span>
              <span class="text-xl font-extrabold text-[#1b4380]">{{ stats.totalEstimatedBudget | currency:'USD':'symbol':'1.0-0' }}</span>
            </div>
          </div>
        </section>
      }
    </div>
  `
})
export class AdminReportsComponent implements OnInit {
  readonly userService = inject(UserManagementService);
  private readonly tenderService = inject(TenderService);

  ngOnInit(): void {
    this.userService.getSystemOverview().subscribe();
  }

  exportUsersCsv(): void {
    this.userService.getUsers({ pageNumber: 1, pageSize: 100 }).subscribe((res) => {
      const lines = [
        ['Id', 'FullName', 'Email', 'Roles', 'IsActive'].join(','),
        ...res.items.map((u) =>
          [u.id, `"${u.fullName.replace(/"/g, '""')}"`, `"${u.email}"`, `"${u.roles.join(';')}"`, u.isActive].join(',')
        )
      ];
      this.downloadCsv(lines.join('\n'), 'system-users-report.csv');
    });
  }

  exportTendersCsv(): void {
    this.tenderService.getTenders(1, 100).subscribe((res) => {
      const lines = [
        ['Id', 'ReferenceNumber', 'Title', 'EstimatedBudget', 'SubmissionDeadline', 'Status'].join(','),
        ...res.items.map((t) =>
          [
            t.id,
            `"${t.referenceNumber}"`,
            `"${t.title.replace(/"/g, '""')}"`,
            t.estimatedBudget,
            t.submissionDeadline,
            t.status
          ].join(',')
        )
      ];
      this.downloadCsv(lines.join('\n'), 'system-tenders-report.csv');
    });
  }

  private downloadCsv(content: string, filename: string): void {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }
}
