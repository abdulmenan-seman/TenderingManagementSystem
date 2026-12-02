import { Component, OnInit, computed, inject } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { ProcurementService } from '../../../../core/services/procurement.service';
import { TenderService } from '../../../../core/services/tender.service';

@Component({
  selector: 'app-procurement-reports',
  standalone: true,
  imports: [CommonModule, MatIconModule, CurrencyPipe],
  template: `
    <div class="space-y-6">
      <header class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-[#1b4380]">Procurement Reports &amp; Analytics</h1>
          <p class="text-xs sm:text-sm text-slate-500">Live procurement pipeline metrics and CSV tender export.</p>
        </div>
        <button
          type="button"
          (click)="exportTendersCsv()"
          [disabled]="!tenderService.tenders().length"
          class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50">
          <mat-icon class="!w-4 !h-4 !text-base">download</mat-icon>
          <span>Export Tenders CSV</span>
        </button>
      </header>

      @if (procurementService.overview(); as stats) {
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-2">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-400">Tender Status Breakdown</h2>
            <div class="space-y-2 text-sm pt-2">
              <div class="flex justify-between"><span class="text-slate-600">Draft</span><span class="font-bold">{{ stats.draftCount }}</span></div>
              <div class="flex justify-between"><span class="text-slate-600">Published</span><span class="font-bold text-emerald-700">{{ stats.publishedCount }}</span></div>
              <div class="flex justify-between"><span class="text-slate-600">Under Evaluation</span><span class="font-bold text-amber-700">{{ stats.underEvaluationCount }}</span></div>
              <div class="flex justify-between"><span class="text-slate-600">Awarded</span><span class="font-bold text-purple-700">{{ stats.awardedCount }}</span></div>
              <div class="flex justify-between"><span class="text-slate-600">Closed</span><span class="font-bold text-red-700">{{ stats.closedCount }}</span></div>
            </div>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-400">Budget vs Awarded</h2>
            <div class="pt-2 space-y-3">
              <div>
                <p class="text-xs text-slate-500">Total Estimated Budget</p>
                <p class="text-2xl font-extrabold text-[#1b4380]">{{ stats.totalEstimatedBudget | currency:'USD':'symbol':'1.0-0' }}</p>
              </div>
              <div>
                <p class="text-xs text-slate-500">Total Awarded Value</p>
                <p class="text-2xl font-extrabold text-emerald-600">{{ totalAwarded() | currency:'USD':'symbol':'1.0-0' }}</p>
              </div>
            </div>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-400">Vendor Participation</h2>
            <div class="pt-2 space-y-3">
              <div>
                <p class="text-xs text-slate-500">Total Bids Received</p>
                <p class="text-2xl font-extrabold text-sky-700">{{ stats.totalBids }}</p>
              </div>
              <div>
                <p class="text-xs text-slate-500">Average Bids per Tender</p>
                <p class="text-2xl font-extrabold text-slate-800">{{ averageBidsPerTender() }}</p>
              </div>
            </div>
          </div>
        </section>
      }
    </div>
  `
})
export class ProcurementReportsComponent implements OnInit {
  readonly procurementService = inject(ProcurementService);
  readonly tenderService = inject(TenderService);

  readonly totalAwarded = computed(() =>
    this.procurementService.awards().reduce((sum, a) => sum + a.awardedAmount, 0)
  );

  readonly averageBidsPerTender = computed(() => {
    const overview = this.procurementService.overview();
    if (!overview || overview.totalTenders === 0) return '0.0';
    return (overview.totalBids / overview.totalTenders).toFixed(1);
  });

  ngOnInit(): void {
    this.procurementService.loadOverview().subscribe();
    this.procurementService.loadAwards().subscribe();
    this.tenderService.getTenders(1, 100).subscribe();
  }

  exportTendersCsv(): void {
    const rows = this.tenderService.tenders();
    const header = ['ReferenceNumber', 'Title', 'EstimatedBudget', 'SubmissionDeadline', 'Status'];
    const lines = [
      header.join(','),
      ...rows.map((t) =>
        [
          `"${t.referenceNumber.replace(/"/g, '""')}"`,
          `"${t.title.replace(/"/g, '""')}"`,
          t.estimatedBudget,
          t.submissionDeadline,
          t.status
        ].join(',')
      )
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tenders-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
