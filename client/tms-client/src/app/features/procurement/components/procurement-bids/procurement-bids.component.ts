import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { ProcurementService } from '../../../../core/services/procurement.service';
import { TenderService } from '../../../../core/services/tender.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-procurement-bids',
  standalone: true,
  imports: [CommonModule, MatIconModule, CurrencyPipe, DatePipe],
  template: `
    <div class="space-y-6">
      <header class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-[#1b4380]">Submitted Bids</h1>
          <p class="text-xs sm:text-sm text-slate-500">Inspect vendor proposals, download documents, and manage bid review statuses.</p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <select
            [value]="selectedTenderId()"
            (change)="onTenderFilter($event)"
            class="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
            <option [value]="0">All Tenders</option>
            @for (tender of tenderService.tenders(); track tender.id) {
              <option [value]="tender.id">{{ tender.referenceNumber }} — {{ tender.title }}</option>
            }
          </select>

          <select
            [value]="selectedStatus()"
            (change)="onStatusFilter($event)"
            class="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
            <option value="">All Statuses</option>
            <option value="Submitted">Submitted</option>
            <option value="UnderReview">Under Review</option>
            <option value="Awarded">Awarded</option>
            <option value="Rejected">Rejected</option>
            <option value="Disqualified">Disqualified</option>
          </select>
        </div>
      </header>

      @if (procurementService.error()) {
        <div class="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs font-medium text-red-700">
          {{ procurementService.error() }}
        </div>
      }

      @if (procurementService.isLoading() && !procurementService.bids().length) {
        <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
          Loading submitted bids...
        </div>
      } @else {
        <div class="grid gap-5 lg:grid-cols-2">
          @for (bid of filteredBids(); track bid.id) {
            <article class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4 flex flex-col justify-between">
              <div class="space-y-3">
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <span class="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                      {{ bid.tenderReferenceNumber }}
                    </span>
                    <h2 class="text-base font-bold text-[#1b4380] truncate mt-1">{{ bid.tenderTitle }}</h2>
                    <p class="text-xs text-slate-500">
                      Vendor: <strong class="text-slate-700">{{ bid.companyName }}</strong> ({{ bid.supplierName }})
                    </p>
                    <p class="text-[11px] text-slate-400">{{ bid.supplierEmail }}</p>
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

                <div class="grid grid-cols-2 gap-3 bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs">
                  <div>
                    <span class="block text-[10px] uppercase font-semibold text-slate-400">Financial Offer</span>
                    <span class="text-base font-extrabold text-[#1b4380]">{{ bid.financialProposalAmount | currency:'USD':'symbol':'1.0-0' }}</span>
                  </div>
                  <div>
                    <span class="block text-[10px] uppercase font-semibold text-slate-400">Submitted On</span>
                    <span class="text-sm font-semibold text-slate-700">{{ bid.submissionDate | date:'mediumDate' }}</span>
                  </div>
                </div>

                <div class="space-y-1.5 pt-1">
                  <p class="text-xs font-bold uppercase text-slate-500">Documents ({{ bid.documents.length }})</p>
                  @for (doc of bid.documents; track doc.id) {
                    <button
                      type="button"
                      (click)="procurementService.downloadBidDocument(doc.filePath, doc.fileName)"
                      class="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 text-xs text-blue-700">
                      <span class="truncate font-medium">{{ doc.fileName }} <span class="text-slate-400">({{ doc.documentType }})</span></span>
                      <mat-icon class="!w-4 !h-4 !text-base shrink-0">download</mat-icon>
                    </button>
                  } @empty {
                    <p class="text-xs text-slate-400">No documents attached.</p>
                  }
                </div>
              </div>

              @if (bid.status === 'Submitted' || bid.status === 'UnderReview') {
                <div class="pt-3 border-t border-slate-100 flex flex-wrap justify-end gap-2">
                  @if (bid.status === 'Submitted') {
                    <button
                      type="button"
                      (click)="setStatus(bid.id, 'UnderReview')"
                      class="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold">
                      Mark Under Review
                    </button>
                  }
                  <button
                    type="button"
                    (click)="setStatus(bid.id, 'Disqualified')"
                    class="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold">
                    Disqualify
                  </button>
                </div>
              }
            </article>
          } @empty {
            <div class="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
              No bids match your filter.
            </div>
          }
        </div>
      }
    </div>
  `
})
export class ProcurementBidsComponent implements OnInit {
  readonly procurementService = inject(ProcurementService);
  readonly tenderService = inject(TenderService);
  private readonly notificationService = inject(NotificationService);

  readonly selectedTenderId = signal(0);
  readonly selectedStatus = signal('');

  readonly filteredBids = computed(() => {
    const tId = this.selectedTenderId();
    const status = this.selectedStatus();
    return this.procurementService.bids().filter((b) => {
      if (tId > 0 && b.tenderId !== tId) return false;
      if (status && b.status !== status) return false;
      return true;
    });
  });

  constructor() {
    effect(() => {
      const toast = this.notificationService.latestToast();
      if (toast) {
        this.procurementService.loadBids().subscribe();
      }
    });
  }

  ngOnInit(): void {
    this.tenderService.getTenders(1, 50).subscribe();
    this.procurementService.loadBids().subscribe();
  }

  onTenderFilter(event: Event): void {
    this.selectedTenderId.set(Number((event.target as HTMLSelectElement).value || 0));
  }

  onStatusFilter(event: Event): void {
    this.selectedStatus.set((event.target as HTMLSelectElement).value);
  }

  setStatus(bidId: number, status: string): void {
    if (status === 'Disqualified' && !confirm('Disqualify this bid? The supplier will be notified.')) {
      return;
    }
    this.procurementService.updateBidStatus(bidId, status).subscribe();
  }
}
