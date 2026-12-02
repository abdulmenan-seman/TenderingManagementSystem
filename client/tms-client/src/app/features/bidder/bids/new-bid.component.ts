import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { BidService } from '../../../core/services/bid.service';
import { TenderService } from '../../../core/services/tender.service';
import { Tender, TenderStatus } from '../../../core/models/tender.model';

@Component({
  selector: 'app-new-bid',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatIconModule, CurrencyPipe, DatePipe],
  template: `
    <section class="max-w-4xl space-y-6">
      <header class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-blue-600">Bid Submission</p>
          <h1 class="mt-1 text-2xl font-bold text-[#1b4380]">Submit Proposal</h1>
          <p class="mt-0.5 text-sm text-slate-500">
            Select an open tender, enter your financial offer, and attach supporting documents
          </p>
        </div>
        <a
          routerLink="/dashboard/bidder/tenders"
          class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1b4380]">
          <mat-icon class="!w-4 !h-4 !text-base">arrow_back</mat-icon>
          <span>Back to Tenders</span>
        </a>
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Form Column -->
        <form [formGroup]="form" (ngSubmit)="submit()" class="lg:col-span-7 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <label for="bid-tender" class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Target Tender
            </label>
            <select
              id="bid-tender"
              formControlName="tenderId"
              (change)="onTenderSelect()"
              class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600">
              <option [ngValue]="0">Select a published tender...</option>
              @for (tender of availableTenders(); track tender.id) {
                <option [ngValue]="tender.id">
                  {{ tender.referenceNumber }} — {{ tender.title }}
                </option>
              }
            </select>
            @if (availableTenders().length === 0 && !tenderService.loading()) {
              <p class="mt-1.5 text-xs text-amber-700">
                All currently published tenders already have an active bid from your company, or none are open.
              </p>
            }
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="bid-amount" class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Financial Proposal (USD)
              </label>
              <input
                id="bid-amount"
                formControlName="amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="e.g. 25000"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600" />
              @if (form.get('amount')?.invalid && form.get('amount')?.touched) {
                <p class="mt-1 text-xs text-red-600">Enter an amount greater than 0.</p>
              }
            </div>

            <div>
              <label for="bid-doctype" class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Document Category
              </label>
              <select
                id="bid-doctype"
                formControlName="documentType"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600">
                <option value="TechnicalProposal">Technical Proposal</option>
                <option value="FinancialBreakdown">Financial Breakdown</option>
                <option value="ComplianceCert">Compliance Certificate</option>
                <option value="SupportingDocument">Supporting Document</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Supporting Documents (max 20 MB each)
            </label>
            <div class="relative rounded-xl border-2 border-dashed border-slate-300 p-5 text-center hover:bg-slate-50 transition-colors">
              <input
                type="file"
                multiple
                (change)="selectFiles($event)"
                class="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
              <mat-icon class="text-slate-400 !w-8 !h-8 !text-3xl">cloud_upload</mat-icon>
              <p class="mt-1 text-xs font-medium text-slate-600">Click to select files or drag and drop</p>
              <p class="text-[11px] text-slate-400 mt-0.5">PDF, DOCX, XLSX supported</p>
            </div>

            @if (files().length > 0) {
              <ul class="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                @for (file of files(); track $index) {
                  <li class="flex items-center justify-between px-3 py-2 bg-slate-50 text-xs">
                    <span class="truncate font-medium text-slate-700">{{ file.name }}</span>
                    <button type="button" (click)="removeFile($index)" class="text-red-500 hover:text-red-700 ml-2">
                      <mat-icon class="!w-4 !h-4 !text-base">close</mat-icon>
                    </button>
                  </li>
                }
              </ul>
            }
          </div>

          @if (bidService.error()) {
            <div class="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-medium">
              {{ bidService.error() }}
            </div>
          }

          <button
            type="submit"
            [disabled]="form.invalid || bidService.loading()"
            class="w-full rounded-xl bg-[#1b4380] hover:bg-blue-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50 transition-colors">
            {{ bidService.loading() ? 'Submitting Proposal...' : 'Submit Bid Proposal' }}
          </button>
        </form>

        <!-- Selected Tender Summary Sidebar -->
        <aside class="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 h-fit">
          <h2 class="text-sm font-bold uppercase tracking-wider text-slate-500">Selected Tender Summary</h2>
          @if (selectedTender(); as tender) {
            <div class="space-y-3">
              <span class="inline-block text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded">
                {{ tender.referenceNumber }}
              </span>
              <h3 class="text-base font-bold text-[#1b4380]">{{ tender.title }}</h3>
              <p class="text-xs text-slate-600 leading-relaxed">{{ tender.description }}</p>
              <div class="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                <div class="p-2.5 rounded-xl bg-slate-50">
                  <span class="block text-slate-400">Est. Budget</span>
                  <span class="font-bold text-slate-800">{{ tender.estimatedBudget | currency:'USD':'symbol':'1.0-0' }}</span>
                </div>
                <div class="p-2.5 rounded-xl bg-slate-50">
                  <span class="block text-slate-400">Deadline</span>
                  <span class="font-bold text-slate-800">{{ tender.submissionDeadline | date:'mediumDate' }}</span>
                </div>
              </div>
              @if (tender.documents.length > 0) {
                <div class="pt-2 border-t border-slate-100 space-y-1.5">
                  <p class="text-xs font-bold text-slate-600">Tender Documents</p>
                  @for (doc of tender.documents; track doc.id) {
                    <button
                      type="button"
                      (click)="tenderService.downloadTenderDocument(doc.filePath, doc.fileName)"
                      class="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 hover:bg-blue-50 text-xs text-blue-700">
                      <span class="truncate">{{ doc.fileName }}</span>
                      <mat-icon class="!w-4 !h-4 !text-base">download</mat-icon>
                    </button>
                  }
                </div>
              }
            </div>
          } @else {
            <p class="text-xs text-slate-400">Select a tender on the left to review its budget, deadline, and documents before submitting your offer.</p>
          }
        </aside>
      </div>
    </section>
  `
})
export class NewBidComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  readonly bidService = inject(BidService);
  readonly tenderService = inject(TenderService);

  readonly files = signal<File[]>([]);
  readonly selectedTender = signal<Tender | null>(null);

  readonly availableTenders = computed(() => {
    const alreadyBidIds = new Set(this.bidService.bids().map((b) => b.tenderId));
    return this.tenderService.tenders().filter((t) => !alreadyBidIds.has(t.id));
  });

  readonly form = this.fb.nonNullable.group({
    tenderId: [0, [Validators.required, Validators.min(1)]],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    documentType: ['TechnicalProposal', [Validators.required]]
  });

  ngOnInit(): void {
    this.bidService.error.set(null);
    const paramTenderId = Number(this.route.snapshot.queryParamMap.get('tenderId') || 0);
    if (paramTenderId > 0) {
      this.form.patchValue({ tenderId: paramTenderId });
      this.loadTenderDetail(paramTenderId);
    }

    this.tenderService.getTenders(1, 50, TenderStatus.Published).subscribe();
    this.bidService.loadMine().subscribe();
  }

  onTenderSelect(): void {
    const tenderId = this.form.getRawValue().tenderId;
    if (tenderId > 0) {
      this.loadTenderDetail(tenderId);
    } else {
      this.selectedTender.set(null);
    }
  }

  private loadTenderDetail(tenderId: number): void {
    this.tenderService.getTenderById(tenderId).subscribe({
      next: (tender) => this.selectedTender.set(tender)
    });
  }

  selectFiles(event: Event): void {
    const selected = (event.target as HTMLInputElement).files;
    if (selected && selected.length > 0) {
      this.files.update((current) => [...current, ...Array.from(selected)]);
    }
  }

  removeFile(index: number): void {
    this.files.update((current) => current.filter((_, idx) => idx !== index));
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { tenderId, amount, documentType } = this.form.getRawValue();
    this.bidService.submitBid(tenderId, amount, this.files(), documentType).subscribe({
      next: () => this.router.navigate(['/dashboard/bidder/my-bids'])
    });
  }
}
