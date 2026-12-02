import { Component, OnInit, computed, inject } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { BidService } from '../../../core/services/bid.service';

@Component({
  selector: 'app-bidder-results',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, CurrencyPipe, DatePipe],
  template: `
    <section class="space-y-6">
      <header class="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-xl font-bold text-[#1b4380]">Tender Results &amp; Awards</h1>
          <p class="text-xs text-slate-500 mt-0.5">Review evaluation outcomes and award notifications for tenders you participated in</p>
        </div>
        <button
          type="button"
          (click)="bidService.loadResults().subscribe()"
          class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          Refresh Results
        </button>
      </header>

      <!-- Summary Row -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <p class="text-xs font-semibold uppercase text-slate-400">Participated Tenders</p>
          <p class="text-2xl font-extrabold text-[#1b4380] mt-1">{{ bidService.results().length }}</p>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <p class="text-xs font-semibold uppercase text-slate-400">Tenders Won</p>
          <p class="text-2xl font-extrabold text-emerald-600 mt-1">{{ wonCount() }}</p>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <p class="text-xs font-semibold uppercase text-slate-400">Awaiting Decision</p>
          <p class="text-2xl font-extrabold text-amber-600 mt-1">{{ pendingCount() }}</p>
        </div>
      </div>

      @if (bidService.error()) {
        <div class="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-700">
          {{ bidService.error() }}
        </div>
      }

      @if (bidService.loading() && !bidService.results().length) {
        <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
          Loading results...
        </div>
      } @else {
        <div class="space-y-4">
          @for (item of bidService.results(); track item.myBidId) {
            <article class="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div class="space-y-1.5">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded">
                    {{ item.referenceNumber }}
                  </span>
                  <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    Tender: {{ item.tenderStatus }}
                  </span>
                  @if (item.isWinner) {
                    <span class="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                      <mat-icon class="!w-3.5 !h-3.5 !text-sm">emoji_events</mat-icon>
                      <span>Awarded Winner</span>
                    </span>
                  }
                </div>
                <h2 class="text-base font-bold text-[#1b4380]">{{ item.tenderTitle }}</h2>
                @if (item.summaryNotes) {
                  <p class="text-xs text-slate-600">{{ item.summaryNotes }}</p>
                }
              </div>

              <div class="flex flex-wrap items-center gap-6 shrink-0 text-xs">
                <div>
                  <span class="block text-slate-400 uppercase font-semibold">Your Bid</span>
                  <span class="text-sm font-bold text-slate-800">{{ item.myBidAmount | currency:'USD':'symbol':'1.0-0' }}</span>
                </div>
                @if (item.awardedAmount) {
                  <div>
                    <span class="block text-slate-400 uppercase font-semibold">Awarded Value</span>
                    <span class="text-sm font-bold text-emerald-700">{{ item.awardedAmount | currency:'USD':'symbol':'1.0-0' }}</span>
                  </div>
                }
                @if (item.awardedAt) {
                  <div>
                    <span class="block text-slate-400 uppercase font-semibold">Award Date</span>
                    <span class="text-sm font-semibold text-slate-700">{{ item.awardedAt | date:'mediumDate' }}</span>
                  </div>
                }
                <span
                  [ngClass]="{
                    'bg-emerald-50 text-emerald-700 border-emerald-200': item.myBidStatus === 'Awarded',
                    'bg-amber-50 text-amber-700 border-amber-200': item.myBidStatus === 'UnderReview' || item.myBidStatus === 'Submitted',
                    'bg-red-50 text-red-700 border-red-200': item.myBidStatus === 'Rejected' || item.myBidStatus === 'Disqualified'
                  }"
                  class="px-3 py-1 rounded-full border font-semibold">
                  {{ item.myBidStatus }}
                </span>
              </div>
            </article>
          } @empty {
            <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
              <p class="text-sm font-semibold text-slate-700">No tender results available yet.</p>
              <a routerLink="/dashboard/bidder/tenders" class="inline-block px-4 py-2 rounded-xl bg-[#1b4380] text-white text-xs font-semibold">
                Explore Open Tenders
              </a>
            </div>
          }
        </div>
      }
    </section>
  `
})
export class BidderResultsComponent implements OnInit {
  readonly bidService = inject(BidService);

  readonly wonCount = computed(() => this.bidService.results().filter((r) => r.isWinner).length);
  readonly pendingCount = computed(
    () =>
      this.bidService
        .results()
        .filter((r) => r.myBidStatus === 'Submitted' || r.myBidStatus === 'UnderReview').length
  );

  ngOnInit(): void {
    this.bidService.loadResults().subscribe();
  }
}
