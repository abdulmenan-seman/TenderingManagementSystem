import { Component, OnInit, computed, inject } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/services/auth';
import { TenderService } from '../../../core/services/tender.service';
import { BidService } from '../../../core/services/bid.service';
import { NotificationService } from '../../../core/services/notification.service';
import { TenderStatus } from '../../../core/models/tender.model';

@Component({
  selector: 'app-bidder-overview',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, CurrencyPipe, DatePipe],
  template: `
    <div class="space-y-6">
      <!-- Welcome Banner -->
      <section class="rounded-2xl bg-gradient-to-r from-[#1b4380] to-blue-800 text-white p-6 sm:p-8 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div class="space-y-1.5">
          <p class="text-xs font-bold uppercase tracking-widest text-emerald-300">
            {{ authService.currentUser()?.companyName || 'Vendor Portal' }}
          </p>
          <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {{ authService.currentUser()?.fullName || 'Supplier' }}
          </h2>
          <p class="text-xs sm:text-sm text-blue-100 max-w-xl">
            Monitor published tenders, track your submitted proposals, and view real-time evaluation updates.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3 shrink-0">
          <a
            routerLink="/dashboard/bidder/tenders"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors">
            <mat-icon class="!w-4 !h-4 !text-base">search</mat-icon>
            <span>Browse Tenders</span>
          </a>
          <a
            routerLink="/dashboard/bidder/bids/new"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-semibold transition-colors">
            <mat-icon class="!w-4 !h-4 !text-base">add_circle</mat-icon>
            <span>Submit Bid</span>
          </a>
        </div>
      </section>

      <!-- Live KPI Cards -->
      <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
          <div>
            <p class="text-xs font-semibold uppercase text-slate-400">Open Tenders</p>
            <p class="text-2xl font-extrabold text-[#1b4380] mt-1">{{ tenderService.totalCount() }}</p>
          </div>
          <div class="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <mat-icon>article</mat-icon>
          </div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
          <div>
            <p class="text-xs font-semibold uppercase text-slate-400">My Active Bids</p>
            <p class="text-2xl font-extrabold text-[#1b4380] mt-1">{{ activeBidsCount() }}</p>
          </div>
          <div class="w-11 h-11 rounded-xl bg-blue-50 text-[#1b4380] flex items-center justify-center">
            <mat-icon>view_list</mat-icon>
          </div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
          <div>
            <p class="text-xs font-semibold uppercase text-slate-400">Under Review</p>
            <p class="text-2xl font-extrabold text-amber-600 mt-1">{{ underReviewCount() }}</p>
          </div>
          <div class="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <mat-icon>hourglass_top</mat-icon>
          </div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
          <div>
            <p class="text-xs font-semibold uppercase text-slate-400">Awarded Bids</p>
            <p class="text-2xl font-extrabold text-emerald-600 mt-1">{{ awardedCount() }}</p>
          </div>
          <div class="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <mat-icon>emoji_events</mat-icon>
          </div>
        </div>
      </section>

      <!-- Two-Column Workspace Snapshot -->
      <section class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Latest Open Tenders -->
        <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 class="font-bold text-slate-800 text-base">Latest Published Tenders</h3>
              <p class="text-xs text-slate-500">Recent opportunities open for bidding</p>
            </div>
            <a routerLink="/dashboard/bidder/tenders" class="text-xs font-semibold text-blue-700 hover:underline">
              View all
            </a>
          </div>

          <div class="divide-y divide-slate-100">
            @if (tenderService.loading() && !tenderService.tenders().length) {
              <div class="p-6 text-center text-xs text-slate-400">Loading published tenders...</div>
            } @else {
              @for (tender of recentTenders(); track tender.id) {
                <div class="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors">
                  <div class="min-w-0">
                    <span class="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                      {{ tender.referenceNumber }}
                    </span>
                    <p class="text-sm font-bold text-slate-800 truncate mt-1">{{ tender.title }}</p>
                    <p class="text-xs text-slate-500 mt-0.5">
                      Budget: {{ tender.estimatedBudget | currency:'USD':'symbol':'1.0-0' }} · Closes {{ tender.submissionDeadline | date:'mediumDate' }}
                    </p>
                  </div>
                  @if (hasBidForTender(tender.id)) {
                    <span class="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold shrink-0 border border-emerald-200">
                      Bid Submitted
                    </span>
                  } @else {
                    <a
                      [routerLink]="['/dashboard/bidder/bids/new']"
                      [queryParams]="{ tenderId: tender.id }"
                      class="px-3.5 py-2 rounded-xl bg-[#1b4380] hover:bg-blue-900 text-white text-xs font-semibold shrink-0 transition-colors">
                      Bid Now
                    </a>
                  }
                </div>
              } @empty {
                <div class="p-8 text-center text-xs text-slate-400">No open tenders published at the moment.</div>
              }
            }
          </div>
        </div>

        <!-- Recent Bids & Alerts -->
        <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 class="font-bold text-slate-800 text-base">Recent Bid Submissions</h3>
              <p class="text-xs text-slate-500">
                Unread alerts: {{ notificationService.unreadCount() }}
              </p>
            </div>
            <a routerLink="/dashboard/bidder/my-bids" class="text-xs font-semibold text-blue-700 hover:underline">
              Manage bids
            </a>
          </div>

          <div class="divide-y divide-slate-100">
            @if (bidService.loading() && !bidService.bids().length) {
              <div class="p-6 text-center text-xs text-slate-400">Loading your bids...</div>
            } @else {
              @for (bid of recentBids(); track bid.id) {
                <div class="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors">
                  <div class="min-w-0">
                    <p class="text-sm font-bold text-slate-800 truncate">
                      {{ bid.tenderTitle || ('Tender #' + bid.tenderId) }}
                    </p>
                    <p class="text-xs text-slate-500 mt-0.5">
                      {{ bid.tenderReferenceNumber ? bid.tenderReferenceNumber + ' · ' : '' }}{{ bid.financialProposalAmount | currency:'USD':'symbol':'1.0-0' }} · {{ bid.submissionDate | date:'mediumDate' }}
                    </p>
                  </div>
                  <span
                    [ngClass]="{
                      'bg-blue-50 text-blue-700 border-blue-200': bid.status === 'Submitted',
                      'bg-amber-50 text-amber-700 border-amber-200': bid.status === 'UnderReview',
                      'bg-emerald-50 text-emerald-700 border-emerald-200': bid.status === 'Awarded',
                      'bg-red-50 text-red-700 border-red-200': bid.status === 'Rejected' || bid.status === 'Disqualified'
                    }"
                    class="px-2.5 py-1 rounded-full text-xs font-semibold border shrink-0">
                    {{ bid.status }}
                  </span>
                </div>
              } @empty {
                <div class="p-8 text-center text-xs text-slate-400">
                  You have not submitted any bids yet.
                </div>
              }
            }
          </div>
        </div>
      </section>
    </div>
  `
})
export class BidderOverviewComponent implements OnInit {
  readonly authService = inject(AuthService);
  readonly tenderService = inject(TenderService);
  readonly bidService = inject(BidService);
  readonly notificationService = inject(NotificationService);

  readonly recentTenders = computed(() => this.tenderService.tenders().slice(0, 4));
  readonly recentBids = computed(() => this.bidService.bids().slice(0, 4));
  readonly activeBidsCount = computed(() => this.bidService.bids().length);
  readonly underReviewCount = computed(
    () => this.bidService.bids().filter((b) => b.status === 'UnderReview').length
  );
  readonly awardedCount = computed(
    () => this.bidService.bids().filter((b) => b.status === 'Awarded').length
  );

  private readonly submittedTenderIds = computed(
    () => new Set(this.bidService.bids().map((bid) => bid.tenderId))
  );

  ngOnInit(): void {
    this.tenderService.getTenders(1, 6, TenderStatus.Published).subscribe();
    this.bidService.loadMine().subscribe();
  }

  hasBidForTender(tenderId: number): boolean {
    return this.submittedTenderIds().has(tenderId);
  }
}
