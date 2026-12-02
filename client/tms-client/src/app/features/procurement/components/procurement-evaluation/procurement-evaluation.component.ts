import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { TenderService } from '../../../../core/services/tender.service';
import { ProcurementService } from '../../../../core/services/procurement.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-procurement-evaluation',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, CurrencyPipe, DatePipe],
  template: `
    <div class="space-y-6">
      <header class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-[#1b4380]">Evaluation Matrix &amp; Scoring</h1>
          <p class="text-xs sm:text-sm text-slate-500">Monitor evaluator scoring progress, compare weighted scores, and finalize tender awards.</p>
        </div>

        <select
          [value]="selectedTenderId()"
          (change)="onTenderChange($event)"
          class="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 min-w-[260px]">
          <option [value]="0">Select a tender...</option>
          @for (tender of tenderService.tenders(); track tender.id) {
            <option [value]="tender.id">{{ tender.referenceNumber }} — {{ tender.title }} ({{ tender.status }})</option>
          }
        </select>
      </header>

      @if (awardNotice()) {
        <div class="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-semibold text-emerald-800">
          {{ awardNotice() }}
        </div>
      }

      @if (procurementService.error()) {
        <div class="rounded-xl bg-red-50 border border-red-200 p-4 text-xs font-medium text-red-700">
          {{ procurementService.error() }}
        </div>
      }

      @if (procurementService.evaluationSummary(); as summary) {
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Criteria Card -->
          <div class="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-bold uppercase tracking-wider text-slate-500">Criteria Weights</h2>
              <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">{{ summary.status }}</span>
            </div>

            <div class="space-y-2.5">
              @for (c of summary.criteria; track c.id) {
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                  <div class="flex justify-between font-bold text-[#1b4380]">
                    <span>{{ c.criteriaName }}</span>
                    <span>{{ c.weightPercentage }}%</span>
                  </div>
                  <p class="text-slate-500 mt-0.5">{{ c.description }} · Max {{ c.maxScore }}</p>
                </div>
              } @empty {
                <p class="text-xs text-slate-400">No evaluation criteria configured for this tender.</p>
              }
            </div>
          </div>

          <!-- Ranked Bids & Awarding -->
          <div class="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="text-base font-bold text-[#1b4380]">Ranked Supplier Proposals</h2>
                <p class="text-xs text-slate-500">Weighted scores calculated across submitted criteria evaluations</p>
              </div>
              <span class="text-xs font-semibold text-slate-500">{{ summary.bids.length }} Bid(s)</span>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead class="bg-slate-50 border-y border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th class="py-2.5 px-3">Vendor</th>
                    <th class="py-2.5 px-3">Offer</th>
                    <th class="py-2.5 px-3">Evaluations</th>
                    <th class="py-2.5 px-3">Weighted Score</th>
                    <th class="py-2.5 px-3">Status</th>
                    <th class="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (bid of summary.bids; track bid.bidId) {
                    <tr class="hover:bg-slate-50/70">
                      <td class="py-3 px-3 font-semibold text-slate-800">{{ bid.companyName }}</td>
                      <td class="py-3 px-3 text-slate-700">{{ bid.financialProposalAmount | currency:'USD':'symbol':'1.0-0' }}</td>
                      <td class="py-3 px-3 text-xs text-slate-500">{{ bid.evaluatorCount }} evaluator(s) ({{ bid.evaluationsCount }} scores)</td>
                      <td class="py-3 px-3 font-extrabold text-[#1b4380]">{{ bid.weightedScore }}%</td>
                      <td class="py-3 px-3">
                        <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">{{ bid.status }}</span>
                      </td>
                      <td class="py-3 px-3 text-right">
                        @if (!summary.finalResult && (summary.status === 'UnderEvaluation' || summary.status === 'Closed') && bid.status !== 'Disqualified') {
                          <button
                            type="button"
                            (click)="finalizeAward(summary.tenderId, bid.bidId, bid.companyName)"
                            class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">
                            Award Bid
                          </button>
                        } @else if (summary.finalResult?.winningBidId === bid.bidId) {
                          <span class="text-xs font-bold text-emerald-700">Winner</span>
                        }
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="6" class="py-8 text-center text-xs text-slate-400">No active bids submitted for this tender.</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            @if (!summary.finalResult && (summary.status === 'UnderEvaluation' || summary.status === 'Closed')) {
              <div class="pt-3 border-t border-slate-100">
                <label class="block text-xs font-bold uppercase text-slate-500 mb-1.5">Award Decision Notes (Optional)</label>
                <input
                  type="text"
                  [(ngModel)]="remarks"
                  placeholder="Enter summary notes before clicking Award Bid..."
                  class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-800" />
              </div>
            }

            @if (summary.finalResult; as finalRes) {
              <div class="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-900 space-y-1">
                <p class="font-bold">Award Finalized on {{ finalRes.awardedAt | date:'mediumDate' }}</p>
                <p>Awarded Amount: <strong>{{ finalRes.awardedAmount | currency:'USD':'symbol':'1.0-0' }}</strong></p>
                @if (finalRes.summaryNotes) {
                  <p>Notes: {{ finalRes.summaryNotes }}</p>
                }
              </div>
            }
          </div>
        </section>
      } @else {
        <div class="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-400">
          Select a tender above to inspect its criteria and evaluation scores.
        </div>
      }
    </div>
  `
})
export class ProcurementEvaluationComponent implements OnInit {
  readonly tenderService = inject(TenderService);
  readonly procurementService = inject(ProcurementService);
  private readonly notificationService = inject(NotificationService);

  readonly selectedTenderId = signal(0);
  readonly awardNotice = signal<string | null>(null);
  remarks = '';

  constructor() {
    effect(() => {
      const toast = this.notificationService.latestToast();
      const id = this.selectedTenderId();
      if (toast && id > 0) {
        this.procurementService.loadEvaluationSummary(id).subscribe();
      }
    });
  }

  ngOnInit(): void {
    this.tenderService.getTenders(1, 50).subscribe({
      next: (res) => {
        const preferred =
          res.items.find((t) => t.status === 'UnderEvaluation') ||
          res.items.find((t) => t.status === 'Published') ||
          res.items[0];
        if (preferred) {
          this.selectedTenderId.set(preferred.id);
          this.procurementService.loadEvaluationSummary(preferred.id).subscribe();
        }
      }
    });
  }

  onTenderChange(event: Event): void {
    const id = Number((event.target as HTMLSelectElement).value || 0);
    this.selectedTenderId.set(id);
    if (id > 0) {
      this.procurementService.loadEvaluationSummary(id).subscribe();
    } else {
      this.procurementService.evaluationSummary.set(null);
    }
  }

  finalizeAward(tenderId: number, bidId: number, companyName: string): void {
    if (!confirm(`Award this tender to ${companyName}?`)) return;

    this.awardNotice.set(null);
    this.procurementService.finalizeResult(tenderId, bidId, this.remarks).subscribe({
      next: () => {
        this.awardNotice.set(`Tender awarded to ${companyName}. Notifications sent to participants.`);
        this.procurementService.loadEvaluationSummary(tenderId).subscribe();
        this.tenderService.getTenders(1, 50).subscribe();
      }
    });
  }
}
