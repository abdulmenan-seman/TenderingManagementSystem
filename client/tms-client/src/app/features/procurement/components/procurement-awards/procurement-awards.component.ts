import { Component, OnInit, computed, inject } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ProcurementService } from '../../../../core/services/procurement.service';

@Component({
  selector: 'app-procurement-awards',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, CurrencyPipe, DatePipe],
  template: `
    <div class="space-y-6">
      <header class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-[#1b4380]">Contract Awards</h1>
          <p class="text-xs sm:text-sm text-slate-500">Official record of finalized tender awards and winning suppliers.</p>
        </div>
        <a
          routerLink="/dashboard/procurement/evaluation"
          class="px-4 py-2 rounded-xl bg-[#1b4380] hover:bg-blue-900 text-white text-xs font-semibold">
          Go to Evaluation &amp; Awarding
        </a>
      </header>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <p class="text-xs font-semibold uppercase text-slate-400">Total Awarded Contracts</p>
          <p class="text-2xl font-extrabold text-[#1b4380] mt-1">{{ procurementService.awards().length }}</p>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <p class="text-xs font-semibold uppercase text-slate-400">Total Awarded Value</p>
          <p class="text-2xl font-extrabold text-emerald-600 mt-1">{{ totalAwardedValue() | currency:'USD':'symbol':'1.0-0' }}</p>
        </div>
      </div>

      @if (procurementService.isLoading() && !procurementService.awards().length) {
        <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
          Loading awards...
        </div>
      } @else {
        <div class="space-y-4">
          @for (award of procurementService.awards(); track award.id) {
            <article class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div class="space-y-1.5">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded">{{ award.tenderReferenceNumber }}</span>
                  <span class="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    <mat-icon class="!w-3.5 !h-3.5 !text-sm">emoji_events</mat-icon>
                    <span>Awarded</span>
                  </span>
                </div>
                <h2 class="text-base font-bold text-[#1b4380]">{{ award.tenderTitle }}</h2>
                <p class="text-xs text-slate-600">
                  Winner: <strong class="text-slate-800">{{ award.winningCompanyName }}</strong> (Bid #{{ award.winningBidId }})
                </p>
                @if (award.summaryNotes) {
                  <p class="text-xs text-slate-500">{{ award.summaryNotes }}</p>
                }
              </div>

              <div class="flex flex-wrap gap-6 text-xs shrink-0">
                <div>
                  <span class="block text-slate-400 uppercase font-semibold">Est. Budget</span>
                  <span class="text-sm font-semibold text-slate-700">{{ award.estimatedBudget | currency:'USD':'symbol':'1.0-0' }}</span>
                </div>
                <div>
                  <span class="block text-slate-400 uppercase font-semibold">Awarded Amount</span>
                  <span class="text-base font-extrabold text-emerald-700">{{ award.awardedAmount | currency:'USD':'symbol':'1.0-0' }}</span>
                </div>
                <div>
                  <span class="block text-slate-400 uppercase font-semibold">Awarded On</span>
                  <span class="text-sm font-semibold text-slate-700">{{ award.awardedAt | date:'mediumDate' }}</span>
                </div>
              </div>
            </article>
          } @empty {
            <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
              No tenders have been awarded yet.
            </div>
          }
        </div>
      }
    </div>
  `
})
export class ProcurementAwardsComponent implements OnInit {
  readonly procurementService = inject(ProcurementService);

  readonly totalAwardedValue = computed(() =>
    this.procurementService.awards().reduce((sum, item) => sum + item.awardedAmount, 0)
  );

  ngOnInit(): void {
    this.procurementService.loadAwards().subscribe();
  }
}
