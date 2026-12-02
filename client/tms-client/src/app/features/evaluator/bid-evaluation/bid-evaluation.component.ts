import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { forkJoin } from 'rxjs';
import {
  EvaluatorService,
  EvaluatorWorkspaceBid
} from '../../../core/services/evaluator.service';

interface CriterionDraft {
  criteriaId: number;
  criteriaName: string;
  description: string;
  weightPercentage: number;
  maxScore: number;
  score: number;
  remarks: string;
}

@Component({
  selector: 'app-bid-evaluation',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, CurrencyPipe, DatePipe],
  template: `
    <div class="space-y-6">
      <!-- Top Selector Bar -->
      <header class="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-[#1b4380]">Bid Scoring &amp; Evaluation</h2>
          <p class="text-xs text-slate-500 font-medium mt-0.5">
            Inspect vendor proposals, download documents, and score against tender criteria
          </p>
        </div>

        <select
          [value]="selectedTenderId()"
          (change)="onTenderChange($event)"
          class="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 min-w-[260px]">
          <option [value]="0">Select assigned tender...</option>
          @for (t of evaluatorService.assignedTenders(); track t.id) {
            <option [value]="t.id">{{ t.referenceNumber }} — {{ t.title }}</option>
          }
        </select>
      </header>

      @if (saveMessage()) {
        <div class="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-semibold text-emerald-800">
          {{ saveMessage() }}
        </div>
      }

      @if (evaluatorService.error()) {
        <div class="rounded-xl bg-red-50 border border-red-200 p-4 text-xs font-medium text-red-700">
          {{ evaluatorService.error() }}
        </div>
      }

      @if (evaluatorService.loading() && !evaluatorService.workspace()) {
        <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
          Loading evaluation workspace...
        </div>
      } @else if (evaluatorService.workspace(); as ws) {
        <!-- Tender Details & Documents -->
        <section class="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span class="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded">{{ ws.tender.referenceNumber }}</span>
              <h3 class="text-lg font-bold text-[#1b4380] mt-1">{{ ws.tender.title }}</h3>
            </div>
            <div class="text-xs text-slate-500">
              Budget: <strong class="text-slate-800">{{ ws.tender.estimatedBudget | currency:'USD':'symbol':'1.0-0' }}</strong> · Status: <strong>{{ ws.tender.status }}</strong>
            </div>
          </div>

          @if (ws.tender.documents.length > 0) {
            <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
              @for (doc of ws.tender.documents; track doc.id) {
                <button
                  type="button"
                  (click)="evaluatorService.downloadDocument(doc.filePath, doc.fileName)"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 text-xs font-medium text-blue-700">
                  <mat-icon class="!w-4 !h-4 !text-base">description</mat-icon>
                  <span>{{ doc.fileName }}</span>
                </button>
              }
            </div>
          }
        </section>

        <!-- Bid Selector & Scoring Workspace -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Left: Submitted Bids List & Selected Bid Documents -->
          <div class="lg:col-span-5 space-y-5">
            <div class="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
              <h3 class="font-bold text-slate-800 text-xs uppercase tracking-wider">Submitted Bids ({{ ws.bids.length }})</h3>

              <div class="space-y-2.5">
                @for (bid of ws.bids; track bid.id) {
                  <button
                    type="button"
                    (click)="selectBid(bid)"
                    [ngClass]="selectedBid()?.id === bid.id ? 'border-[#1b4380] bg-blue-50/50 ring-2 ring-blue-500/20' : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'"
                    class="w-full text-left p-3.5 rounded-xl border transition-all space-y-1">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-bold text-sm text-[#1b4380]">{{ bid.companyName }}</span>
                      <span class="text-xs font-bold text-emerald-700">{{ bid.myWeightedScore }}%</span>
                    </div>
                    <p class="text-xs text-slate-600">
                      Offer: {{ bid.financialProposalAmount | currency:'USD':'symbol':'1.0-0' }} · {{ bid.status }}
                    </p>
                    <p class="text-[11px] text-slate-400">Submitted {{ bid.submissionDate | date:'mediumDate' }}</p>
                  </button>
                } @empty {
                  <p class="text-xs text-slate-400 py-4 text-center">No bids submitted for this tender yet.</p>
                }
              </div>
            </div>

            @if (selectedBid(); as activeBid) {
              <div class="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                <h3 class="font-bold text-slate-800 text-xs uppercase tracking-wider">Vendor Bid Documents</h3>
                @for (doc of activeBid.documents; track doc.id) {
                  <button
                    type="button"
                    (click)="evaluatorService.downloadDocument(doc.filePath, doc.fileName)"
                    class="w-full p-2.5 bg-blue-50/50 hover:bg-blue-100/70 rounded-xl border border-blue-100 flex items-center justify-between text-xs text-blue-800">
                    <span class="truncate font-medium">{{ doc.fileName }} <span class="text-slate-400">({{ doc.documentType }})</span></span>
                    <mat-icon class="!w-4 !h-4 !text-base shrink-0">download</mat-icon>
                  </button>
                } @empty {
                  <p class="text-xs text-slate-400">No documents attached to this bid.</p>
                }
              </div>
            }
          </div>

          <!-- Right: Criteria Scoring Form -->
          <div class="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
            @if (selectedBid(); as activeBid) {
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h3 class="font-bold text-[#1b4380] text-base">Scoring: {{ activeBid.companyName }}</h3>
                  <p class="text-xs text-slate-500">Bid #{{ activeBid.id }} · Offer {{ activeBid.financialProposalAmount | currency:'USD':'symbol':'1.0-0' }}</p>
                </div>
                <div class="text-right">
                  <span class="text-[11px] uppercase font-semibold text-slate-400 block">Projected Weighted Score</span>
                  <span class="text-xl font-extrabold text-emerald-600">{{ liveWeightedTotal() }}%</span>
                </div>
              </div>

              @if (drafts().length === 0) {
                <p class="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-4">
                  No evaluation criteria have been defined for this tender yet. Contact the Procurement Officer to add criteria.
                </p>
              } @else {
                <div class="space-y-5">
                  @for (draft of drafts(); track draft.criteriaId; let idx = $index) {
                    <div class="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-3">
                      <div class="flex items-start justify-between gap-3">
                        <div>
                          <p class="text-sm font-bold text-[#1b4380]">
                            {{ draft.criteriaName }}
                            <span class="text-xs font-semibold text-blue-700 ml-1">({{ draft.weightPercentage }}% weight)</span>
                          </p>
                          <p class="text-xs text-slate-500 mt-0.5">{{ draft.description }}</p>
                        </div>
                        <span class="text-xs font-bold text-slate-700 shrink-0">
                          {{ draft.score }} / {{ draft.maxScore }}
                        </span>
                      </div>

                      <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                        <input
                          type="range"
                          [min]="0"
                          [max]="draft.maxScore"
                          step="0.5"
                          [ngModel]="draft.score"
                          (ngModelChange)="updateDraftScore(idx, $event)"
                          class="sm:col-span-9 w-full accent-[#1b4380]" />
                        <input
                          type="number"
                          [min]="0"
                          [max]="draft.maxScore"
                          step="0.5"
                          [ngModel]="draft.score"
                          (ngModelChange)="updateDraftScore(idx, $event)"
                          class="sm:col-span-3 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800" />
                      </div>

                      <textarea
                        rows="2"
                        [ngModel]="draft.remarks"
                        (ngModelChange)="updateDraftRemarks(idx, $event)"
                        placeholder="Justification / comments for this criterion..."
                        class="w-full p-2.5 text-xs border border-slate-200 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30"></textarea>
                    </div>
                  }
                </div>

                <div class="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                  <span class="text-sm font-bold text-slate-800">
                    Total Weighted Score: <span class="text-[#1b4380] text-lg">{{ liveWeightedTotal() }} / 100%</span>
                  </span>
                  <button
                    type="button"
                    [disabled]="isSubmitting()"
                    (click)="submitAllScores()"
                    class="px-5 py-2.5 bg-[#1b4380] hover:bg-blue-900 text-white text-xs font-semibold rounded-xl disabled:opacity-50 transition-colors">
                    {{ isSubmitting() ? 'Submitting Scores...' : 'Submit Evaluation Scores' }}
                  </button>
                </div>
              }
            } @else {
              <p class="text-sm text-slate-400 py-12 text-center">
                Select a bid on the left to review documents and enter evaluation scores.
              </p>
            }
          </div>
        </div>
      } @else {
        <div class="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-400">
          Select an assigned tender above to start evaluating submissions.
        </div>
      }
    </div>
  `
})
export class BidEvaluationComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  readonly evaluatorService = inject(EvaluatorService);

  readonly selectedTenderId = signal(0);
  readonly selectedBid = signal<EvaluatorWorkspaceBid | null>(null);
  readonly drafts = signal<CriterionDraft[]>([]);
  readonly isSubmitting = signal(false);
  readonly saveMessage = signal('');

  readonly liveWeightedTotal = computed(() => {
    const total = this.drafts().reduce((sum, d) => {
      if (d.maxScore <= 0) return sum;
      return sum + (d.score / d.maxScore) * d.weightPercentage;
    }, 0);
    return Number(total.toFixed(2));
  });

  ngOnInit(): void {
    const paramTenderId = Number(this.route.snapshot.queryParamMap.get('tenderId') || 0);
    this.evaluatorService.loadAssignedTenders().subscribe({
      next: (tenders) => {
        const targetId = paramTenderId > 0 ? paramTenderId : tenders[0]?.id ?? 0;
        if (targetId > 0) {
          this.selectedTenderId.set(targetId);
          this.loadWorkspace(targetId);
        }
      }
    });
  }

  onTenderChange(event: Event): void {
    const id = Number((event.target as HTMLSelectElement).value || 0);
    this.selectedTenderId.set(id);
    this.saveMessage.set('');
    if (id > 0) {
      this.loadWorkspace(id);
    } else {
      this.evaluatorService.workspace.set(null);
      this.selectedBid.set(null);
      this.drafts.set([]);
    }
  }

  private loadWorkspace(tenderId: number): void {
    this.evaluatorService.loadWorkspace(tenderId).subscribe({
      next: (ws) => {
        const currentBidId = this.selectedBid()?.id;
        const targetBid = ws.bids.find((b) => b.id === currentBidId) ?? ws.bids[0] ?? null;
        if (targetBid) {
          this.selectBid(targetBid);
        } else {
          this.selectedBid.set(null);
          this.drafts.set([]);
        }
      }
    });
  }

  selectBid(bid: EvaluatorWorkspaceBid): void {
    this.selectedBid.set(bid);
    this.saveMessage.set('');
    const ws = this.evaluatorService.workspace();
    if (!ws) return;

    this.drafts.set(
      ws.criteria.map((c) => {
        const existing = bid.myScores.find((s) => s.criteriaId === c.id);
        return {
          criteriaId: c.id,
          criteriaName: c.criteriaName,
          description: c.description,
          weightPercentage: c.weightPercentage,
          maxScore: c.maxScore,
          score: existing ? existing.score : 0,
          remarks: existing ? existing.remarks : ''
        };
      })
    );
  }

  updateDraftScore(index: number, rawValue: number): void {
    const value = Number(rawValue);
    this.drafts.update((list) =>
      list.map((item, i) =>
        i === index
          ? { ...item, score: Math.min(item.maxScore, Math.max(0, Number.isNaN(value) ? 0 : value)) }
          : item
      )
    );
  }

  updateDraftRemarks(index: number, remarks: string): void {
    this.drafts.update((list) =>
      list.map((item, i) => (i === index ? { ...item, remarks } : item))
    );
  }

  submitAllScores(): void {
    const bid = this.selectedBid();
    const list = this.drafts();
    if (!bid || list.length === 0 || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    this.saveMessage.set('');

    forkJoin(
      list.map((d) => this.evaluatorService.submitScore(bid.id, d.criteriaId, d.score, d.remarks))
    ).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.saveMessage.set(`Evaluation scores saved for ${bid.companyName} (${this.liveWeightedTotal()}%).`);
        this.loadWorkspace(this.selectedTenderId());
      },
      error: () => {
        this.isSubmitting.set(false);
      }
    });
  }
}
