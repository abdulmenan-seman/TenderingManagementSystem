import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { BidService } from '../../../core/services/bid.service';

@Component({
  selector: 'app-my-bids',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, CurrencyPipe, DatePipe],
  template: `
    <section class="space-y-6">
      <header class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 class="text-xl font-bold text-[#1b4380]">My Bids</h1>
          <p class="text-xs text-slate-500 mt-0.5">Track your submitted proposals, attach documents, or withdraw open submissions</p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <select
            [value]="statusFilter()"
            (change)="onStatusFilter($event)"
            class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none">
            <option value="">All Statuses</option>
            <option value="Submitted">Submitted</option>
            <option value="UnderReview">Under Review</option>
            <option value="Awarded">Awarded</option>
            <option value="Rejected">Rejected</option>
            <option value="Disqualified">Disqualified</option>
          </select>

          <a
            routerLink="/dashboard/bidder/bids/new"
            class="px-4 py-2 rounded-xl bg-[#1b4380] hover:bg-blue-900 text-white text-xs font-semibold transition-colors">
            + New Bid
          </a>
        </div>
      </header>

      @if (bidService.error()) {
        <div class="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs font-medium text-red-700">
          {{ bidService.error() }}
        </div>
      }

      @if (bidService.loading() && !bidService.bids().length) {
        <div class="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
          Loading your bids...
        </div>
      } @else if (!filteredBids().length) {
        <div class="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p class="text-sm font-semibold text-slate-700">No bids found.</p>
          <p class="text-xs text-slate-500">Browse published tenders to submit a proposal.</p>
          <a
            routerLink="/dashboard/bidder/tenders"
            class="inline-block px-4 py-2 rounded-xl bg-[#1b4380] text-white text-xs font-semibold">
            Browse Open Tenders
          </a>
        </div>
      } @else {
        <div class="grid gap-5 lg:grid-cols-2">
          @for (bid of filteredBids(); track bid.id) {
            <article class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-4">
              <div class="space-y-4">
                <div class="flex items-start justify-between gap-4">
                  <div class="min-w-0">
                    @if (bid.tenderReferenceNumber) {
                      <span class="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        {{ bid.tenderReferenceNumber }}
                      </span>
                    }
                    <h2 class="font-bold text-[#1b4380] text-base mt-1 truncate">
                      {{ bid.tenderTitle || ('Tender #' + bid.tenderId) }}
                    </h2>
                    <p class="text-xs text-slate-500 mt-0.5">
                      Submitted {{ bid.submissionDate | date:'mediumDate' }}
                      @if (bid.tenderDeadline) {
                        <span> · Closes {{ bid.tenderDeadline | date:'mediumDate' }}</span>
                      }
                    </p>
                  </div>

                  <span
                    [ngClass]="{
                      'bg-blue-50 text-blue-700 border-blue-200': bid.status === 'Submitted',
                      'bg-amber-50 text-amber-700 border-amber-200': bid.status === 'UnderReview',
                      'bg-emerald-50 text-emerald-700 border-emerald-200': bid.status === 'Awarded',
                      'bg-red-50 text-red-700 border-red-200': bid.status === 'Rejected' || bid.status === 'Disqualified'
                    }"
                    class="rounded-full border px-3 py-1 text-xs font-semibold shrink-0">
                    {{ bid.status }}
                  </span>
                </div>

                <div class="grid grid-cols-2 gap-3 text-xs bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <div>
                    <span class="block text-[10px] uppercase font-semibold text-slate-400">Your Proposal</span>
                    <span class="text-base font-extrabold text-[#1b4380]">{{ bid.financialProposalAmount | currency:'USD':'symbol':'1.0-0' }}</span>
                  </div>
                  <div>
                    <span class="block text-[10px] uppercase font-semibold text-slate-400">Tender Status</span>
                    <span class="text-sm font-bold text-slate-700">{{ bid.tenderStatus || 'Active' }}</span>
                  </div>
                </div>

                <div class="border-t border-slate-100 pt-3">
                  <div class="flex items-center justify-between mb-2">
                    <p class="text-xs font-semibold uppercase text-slate-500">
                      Documents ({{ bid.documents.length }})
                    </p>
                    @if (bid.status === 'Submitted') {
                      <label class="text-xs font-semibold text-blue-700 hover:underline cursor-pointer">
                        <span>{{ uploadingBidId() === bid.id ? 'Uploading...' : '+ Add File' }}</span>
                        <input
                          type="file"
                          class="hidden"
                          [disabled]="uploadingBidId() === bid.id"
                          (change)="attachAdditionalDocument(bid.id, $event)" />
                      </label>
                    }
                  </div>
                  <div class="space-y-1.5">
                    @for (doc of bid.documents; track doc.id) {
                      <button
                        type="button"
                        (click)="download(doc.filePath, doc.fileName)"
                        class="w-full flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-left text-xs text-blue-700 hover:bg-blue-50 transition-colors">
                        <span class="truncate font-medium">{{ doc.fileName }} <span class="text-slate-400">({{ doc.documentType }})</span></span>
                        <mat-icon class="!w-4 !h-4 !text-base shrink-0">download</mat-icon>
                      </button>
                    } @empty {
                      <p class="text-xs text-slate-400">No documents attached.</p>
                    }
                  </div>
                </div>
              </div>

              @if (bid.status === 'Submitted') {
                <div class="pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    (click)="withdraw(bid.id)"
                    class="rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors">
                    Withdraw Bid
                  </button>
                </div>
              }
            </article>
          }
        </div>
      }
    </section>
  `
})
export class MyBidsComponent implements OnInit {
  readonly bidService = inject(BidService);
  readonly statusFilter = signal('');
  readonly uploadingBidId = signal<number | null>(null);

  readonly filteredBids = computed(() => {
    const filter = this.statusFilter();
    const all = this.bidService.bids();
    return filter ? all.filter((bid) => bid.status === filter) : all;
  });

  ngOnInit(): void {
    this.bidService.loadMine().subscribe();
  }

  onStatusFilter(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
  }

  attachAdditionalDocument(bidId: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.uploadingBidId.set(bidId);
    this.bidService.uploadDocument(bidId, file, 'SupportingDocument').subscribe({
      next: () => {
        this.uploadingBidId.set(null);
        this.bidService.loadMine().subscribe();
        input.value = '';
      },
      error: () => {
        this.uploadingBidId.set(null);
        input.value = '';
      }
    });
  }

  download(path: string, name: string): void {
    this.bidService.download(path, name);
  }

  withdraw(id: number): void {
    if (confirm('Withdraw this bid? This action cannot be undone.')) {
      this.bidService.withdraw(id).subscribe();
    }
  }
}
