import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { EvaluatorService } from '../../../core/services/evaluator.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-evaluator-reports',
  standalone: true,
  imports: [CommonModule, DatePipe, MatIconModule],
  template: `
    <div class="space-y-6">
      <div class="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-[#1b4380]">Evaluation Summaries &amp; Reports</h2>
          <p class="text-xs text-slate-500 font-medium">All criterion scores you have submitted across assigned tenders</p>
        </div>
        <button
          type="button"
          (click)="exportCsv()"
          [disabled]="!evaluatorService.myReports().length"
          class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50">
          <mat-icon class="!w-4 !h-4 !text-base">download</mat-icon>
          <span>Export CSV</span>
        </button>
      </div>

      @if (evaluatorService.error()) {
        <div class="rounded-xl bg-red-50 border border-red-200 p-4 text-xs text-red-700">
          {{ evaluatorService.error() }}
        </div>
      }

      <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th class="py-3 px-4">Tender</th>
                <th class="py-3 px-4">Vendor</th>
                <th class="py-3 px-4">Criterion</th>
                <th class="py-3 px-4">Score</th>
                <th class="py-3 px-4">Remarks</th>
                <th class="py-3 px-4">Evaluated</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-xs">
              @if (evaluatorService.loading() && !evaluatorService.myReports().length) {
                <tr><td colspan="6" class="py-8 text-center text-slate-400">Loading evaluation reports...</td></tr>
              } @else {
                @for (row of evaluatorService.myReports(); track row.id) {
                  <tr class="hover:bg-slate-50/80">
                    <td class="py-3 px-4">
                      <span class="font-mono font-bold text-blue-700">{{ row.tenderReferenceNumber }}</span>
                      <p class="font-semibold text-slate-800">{{ row.tenderTitle }}</p>
                    </td>
                    <td class="py-3 px-4 font-semibold text-slate-700">{{ row.companyName }}</td>
                    <td class="py-3 px-4">{{ row.criteriaName }} ({{ row.weightPercentage }}%)</td>
                    <td class="py-3 px-4 font-bold text-[#1b4380]">{{ row.assignedScore }} / {{ row.maxScore }}</td>
                    <td class="py-3 px-4 text-slate-600 max-w-xs truncate">{{ row.remarks || '—' }}</td>
                    <td class="py-3 px-4 text-slate-500">{{ row.evaluatedAt | date:'mediumDate' }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="py-10 text-center text-slate-400">
                      You have not submitted any evaluation scores yet.
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class EvaluatorReportsComponent implements OnInit {
  readonly evaluatorService = inject(EvaluatorService);

  ngOnInit(): void {
    this.evaluatorService.loadMyReports().subscribe();
  }

  exportCsv(): void {
    const rows = this.evaluatorService.myReports();
    const lines = [
      ['TenderRef', 'TenderTitle', 'Vendor', 'Criterion', 'WeightPct', 'Score', 'MaxScore', 'Remarks', 'EvaluatedAt'].join(','),
      ...rows.map((r) =>
        [
          `"${r.tenderReferenceNumber}"`,
          `"${r.tenderTitle.replace(/"/g, '""')}"`,
          `"${r.companyName.replace(/"/g, '""')}"`,
          `"${r.criteriaName.replace(/"/g, '""')}"`,
          r.weightPercentage,
          r.assignedScore,
          r.maxScore,
          `"${r.remarks.replace(/"/g, '""')}"`,
          r.evaluatedAt
        ].join(',')
      )
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `evaluator-scores-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
}

@Component({
  selector: 'app-evaluator-notifications',
  standalone: true,
  imports: [CommonModule, DatePipe, MatIconModule],
  template: `
    <div class="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
      <div class="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 class="text-xl font-bold text-[#1b4380]">Notifications &amp; Assignment Alerts</h2>
          <p class="text-xs text-slate-500">
            Real-time SignalR status:
            <strong [class]="notificationService.isConnected() ? 'text-emerald-600' : 'text-slate-400'">
              {{ notificationService.isConnected() ? 'Connected' : 'Reconnecting...' }}
            </strong>
          </p>
        </div>
        @if (notificationService.unreadCount() > 0) {
          <button
            type="button"
            (click)="notificationService.markAllAsRead()"
            class="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100">
            Mark all read ({{ notificationService.unreadCount() }})
          </button>
        }
      </div>

      <div class="space-y-2.5">
        @for (item of notificationService.notifications(); track item.id) {
          <button
            type="button"
            (click)="notificationService.markAsRead(item.id)"
            [class.bg-blue-50/60]="!item.isRead"
            class="w-full text-left p-4 rounded-xl border border-slate-200/80 hover:bg-slate-50 transition-colors flex items-start gap-3">
            <mat-icon [class]="item.isRead ? 'text-slate-400' : 'text-emerald-600'">notifications</mat-icon>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-bold text-[#1b4380]">{{ item.title }}</p>
              <p class="text-xs text-slate-600 mt-0.5">{{ item.message }}</p>
              <p class="text-[10px] text-slate-400 mt-1">{{ item.createdAt | date:'medium' }}</p>
            </div>
          </button>
        } @empty {
          <div class="p-8 text-center text-xs text-slate-400">No notifications received yet.</div>
        }
      </div>
    </div>
  `
})
export class EvaluatorNotificationsComponent {
  readonly notificationService = inject(NotificationService);
}

@Component({
  selector: 'app-evaluator-compliance',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5 max-w-3xl">
      <div class="flex items-center gap-3 border-b border-slate-100 pb-4">
        <div class="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
          <mat-icon>gavel</mat-icon>
        </div>
        <div>
          <h2 class="text-xl font-bold text-[#1b4380]">Evaluator Code of Ethics &amp; Compliance</h2>
          <p class="text-xs text-slate-500">Mandatory procurement evaluation standards</p>
        </div>
      </div>

      <div class="text-sm text-slate-600 space-y-3 leading-relaxed">
        <p>1. <b>Impartiality:</b> Score every bid strictly against the published technical and financial criteria without bias.</p>
        <p>2. <b>Conflict of Interest:</b> Notify the Procurement Officer and recuse yourself immediately if any personal or commercial conflict exists.</p>
        <p>3. <b>Confidentiality:</b> Do not share vendor pricing, technical proposals, or scoring remarks outside the audit-logged workspace.</p>
      </div>

      <label class="flex items-center gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer text-xs font-semibold text-slate-700">
        <input
          type="checkbox"
          [checked]="acknowledged()"
          (change)="acknowledged.set(!acknowledged())"
          class="w-4 h-4 rounded text-emerald-600" />
        <span>I acknowledge and adhere to the ProcureX Evaluator Code of Ethics for this session.</span>
      </label>
    </div>
  `
})
export class EvaluatorComplianceComponent {
  readonly acknowledged = signal(true);
}
