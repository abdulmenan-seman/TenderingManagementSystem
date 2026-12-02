import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { EvaluatorCriterion, EvaluatorService, AssignedTenderSummary } from '../../../core/services/evaluator.service';
import { NotificationService } from '../../../core/services/notification.service';

interface AssignedTenderWithCriteria extends AssignedTenderSummary {
  criteria: EvaluatorCriterion[];
}

@Component({
  selector: 'app-assigned-tenders',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, DatePipe],
  template: `
    <div class="space-y-6">
      <div class="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-[#1b4380]">Assigned Tenders for Evaluation</h2>
          <p class="text-xs text-slate-500 font-medium">Review specifications, criteria weights, and submitted vendor proposals</p>
        </div>
        <span class="px-3.5 py-1.5 bg-blue-50 text-blue-700 text-xs font-bold rounded-full border border-blue-100 w-fit">
          {{ tenders().length }} Assigned
        </span>
      </div>

      @if (evaluatorService.error()) {
        <div class="rounded-xl bg-red-50 border border-red-200 p-4 text-xs font-medium text-red-700">
          {{ evaluatorService.error() }}
        </div>
      }

      @if (evaluatorService.loading() && !tenders().length) {
        <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
          Loading assigned tenders...
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          @for (tender of tenders(); track tender.id) {
            <article class="bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow">
              <div class="space-y-3">
                <div class="flex justify-between items-center gap-2">
                  <span class="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md">
                    {{ tender.referenceNumber }}
                  </span>
                  <span
                    [ngClass]="{
                      'bg-amber-100 text-amber-800': tender.status === 'UnderEvaluation',
                      'bg-emerald-100 text-emerald-800': tender.status === 'Published',
                      'bg-purple-100 text-purple-800': tender.status === 'Awarded',
                      'bg-slate-100 text-slate-700': tender.status === 'Closed' || tender.status === 'Draft'
                    }"
                    class="text-xs font-bold px-2.5 py-1 rounded-full">
                    {{ tender.status }}
                  </span>
                </div>

                <h3 class="font-bold text-[#1b4380] text-base leading-snug">{{ tender.title }}</h3>
                <p class="text-xs text-slate-500 line-clamp-2">{{ tender.description }}</p>

                <div class="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div class="p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <span class="block text-[10px] uppercase text-slate-400 font-semibold">Submissions</span>
                    <span class="font-bold text-slate-800">{{ tender.bidCount }} Bid(s)</span>
                  </div>
                  <div class="p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <span class="block text-[10px] uppercase text-slate-400 font-semibold">Deadline</span>
                    <span class="font-bold text-slate-800">{{ tender.submissionDeadline | date:'mediumDate' }}</span>
                  </div>
                </div>

                <div class="pt-2 border-t border-slate-100">
                  <p class="text-xs font-bold uppercase tracking-wide text-slate-500">Evaluation Criteria</p>
                  <div class="mt-2 space-y-2">
                    @for (criterion of tender.criteria; track criterion.id) {
                      <div class="rounded-xl bg-slate-50 p-2.5">
                        <div class="flex justify-between gap-2 text-xs">
                          <span class="font-semibold text-slate-700">{{ criterion.criteriaName }}</span>
                          <span class="font-bold text-blue-700">{{ criterion.weightPercentage }}%</span>
                        </div>
                        <p class="mt-0.5 text-[11px] text-slate-500">{{ criterion.description }} · Max {{ criterion.maxScore }}</p>
                      </div>
                    } @empty {
                      <p class="text-xs text-slate-400">No criteria defined yet.</p>
                    }
                  </div>
                </div>
              </div>

              <a
                routerLink="/dashboard/evaluator/bid-evaluation"
                [queryParams]="{ tenderId: tender.id }"
                class="mt-6 w-full py-2.5 bg-[#1b4380] text-white text-xs font-semibold rounded-xl hover:bg-blue-900 transition-colors flex items-center justify-center gap-2">
                <mat-icon class="!w-4 !h-4 !text-base">fact_check</mat-icon>
                <span>Evaluate Submissions</span>
              </a>
            </article>
          } @empty {
            <div class="md:col-span-2 lg:col-span-3 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
              No tenders have been assigned to you yet.
            </div>
          }
        </div>
      }
    </div>
  `
})
export class AssignedTendersComponent implements OnInit {
  readonly evaluatorService = inject(EvaluatorService);
  private readonly notificationService = inject(NotificationService);

  readonly tenders = signal<AssignedTenderWithCriteria[]>([]);

  constructor() {
    effect(() => {
      const toast = this.notificationService.latestToast();
      if (toast) {
        this.loadAssigned();
      }
    });
  }

  ngOnInit(): void {
    this.loadAssigned();
  }

  private loadAssigned(): void {
    this.evaluatorService.loadAssignedTenders().subscribe({
      next: (list) => {
        this.tenders.set(list.map((t) => ({ ...t, criteria: [] })));
        list.forEach((tender) => {
          this.evaluatorService.getTenderCriteria(tender.id).subscribe({
            next: (criteria) => {
              this.tenders.update((items) =>
                items.map((item) => (item.id === tender.id ? { ...item, criteria } : item))
              );
            }
          });
        });
      }
    });
  }
}
