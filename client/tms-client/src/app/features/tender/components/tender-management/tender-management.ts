import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { TenderService } from '../../../../core/services/tender.service';
import { ProcurementService, BidScoreSummary } from '../../../../core/services/procurement.service';
import { Tender, TenderStatus } from '../../../../core/models/tender.model';

@Component({
  selector: 'app-tender-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, CurrencyPipe, DatePipe],
  templateUrl: './tender-management.html',
  styleUrl: './tender-management.scss'
})
export class TenderManagementComponent implements OnInit {
  readonly tenderService = inject(TenderService);
  readonly procurementService = inject(ProcurementService);
  private readonly fb = inject(FormBuilder);

  TenderStatus = TenderStatus;

  // Pagination & Filter Signals
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);
  readonly selectedStatusFilter = signal<TenderStatus | ''>('');
  readonly actionSuccess = signal<string | null>(null);

  // Modal Signals
  readonly isFormModalOpen = signal(false);
  readonly isDetailModalOpen = signal(false);
  readonly isAwardModalOpen = signal(false);
  readonly isAssignmentModalOpen = signal(false);
  readonly isCriteriaModalOpen = signal(false);
  readonly isEditing = signal(false);
  readonly editingTenderId = signal<number | null>(null);

  readonly selectedTenderForDetail = signal<Tender | null>(null);
  readonly selectedTenderForAward = signal<Tender | null>(null);
  readonly selectedTenderForAssignment = signal<Tender | null>(null);
  readonly selectedTenderForCriteria = signal<Tender | null>(null);

  readonly evaluators = signal<{ id: number; fullName: string; email: string }[]>([]);
  readonly assignedEvaluators = signal<{ id: number; fullName: string; email: string }[]>([]);
  readonly criteria = signal<{ id: number; criteriaName: string; description: string; weightPercentage: number; maxScore: number }[]>([]);
  readonly awardCandidates = signal<BidScoreSummary[]>([]);
  readonly selectedEvaluatorId = signal<number | null>(null);

  readonly remainingCriteriaWeight = computed(() =>
    Math.max(0, 100 - this.criteria().reduce((total, c) => total + c.weightPercentage, 0))
  );

  // File Staging
  readonly stagedFiles = signal<File[]>([]);

  // Forms
  tenderForm!: FormGroup;
  awardForm!: FormGroup;
  criteriaForm!: FormGroup;

  ngOnInit(): void {
    this.initForms();
    this.loadTenders();
  }

  private initForms(): void {
    this.tenderForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5)]],
      referenceNumber: ['', [Validators.required]],
      description: ['', [Validators.required]],
      estimatedBudget: [0, [Validators.required, Validators.min(1)]],
      submissionDeadline: ['', [Validators.required]]
    });

    this.awardForm = this.fb.group({
      winningBidId: [0, [Validators.required, Validators.min(1)]],
      remarks: ['']
    });

    this.criteriaForm = this.fb.group({
      criteriaName: ['', [Validators.required]],
      description: ['', [Validators.required]],
      weightPercentage: [0, [Validators.required, Validators.min(0.01), Validators.max(100)]],
      maxScore: [100, [Validators.required, Validators.min(0.01)]]
    });
  }

  loadTenders(): void {
    const filter = this.selectedStatusFilter() || undefined;
    this.tenderService.getTenders(this.currentPage(), this.pageSize(), filter).subscribe();
  }

  onFilterChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as TenderStatus | '';
    this.selectedStatusFilter.set(value);
    this.currentPage.set(1);
    this.loadTenders();
  }

  changePage(nextPage: number): void {
    this.currentPage.set(nextPage);
    this.loadTenders();
  }

  // --- Modal Controllers ---

  openCreateModal(): void {
    this.tenderService.error.set(null);
    this.isEditing.set(false);
    this.editingTenderId.set(null);
    this.tenderForm.reset();
    this.stagedFiles.set([]);
    this.isFormModalOpen.set(true);
  }

  openEditModal(tender: Tender): void {
    this.tenderService.error.set(null);
    this.isEditing.set(true);
    this.editingTenderId.set(tender.id);
    this.tenderForm.patchValue({
      title: tender.title,
      referenceNumber: tender.referenceNumber,
      description: tender.description,
      estimatedBudget: tender.estimatedBudget,
      submissionDeadline: tender.submissionDeadline
        ? new Date(tender.submissionDeadline).toISOString().split('T')[0]
        : ''
    });
    this.stagedFiles.set([]);
    this.isFormModalOpen.set(true);
  }

  closeFormModal(): void {
    this.isFormModalOpen.set(false);
  }

  openDetailModal(tender: Tender): void {
    this.selectedTenderForDetail.set(tender);
    this.isDetailModalOpen.set(true);
    this.tenderService.getTenderById(tender.id).subscribe({
      next: (full) => this.selectedTenderForDetail.set(full)
    });
    this.tenderService.getTenderCriteria(tender.id).subscribe((c) => this.criteria.set(c));
    this.tenderService.getAssignedEvaluators(tender.id).subscribe((e) => this.assignedEvaluators.set(e));
  }

  closeDetailModal(): void {
    this.isDetailModalOpen.set(false);
    this.selectedTenderForDetail.set(null);
  }

  openAwardModal(tender: Tender): void {
    this.tenderService.error.set(null);
    this.selectedTenderForAward.set(tender);
    this.awardCandidates.set([]);
    this.awardForm.reset({ winningBidId: 0, remarks: '' });
    this.isAwardModalOpen.set(true);

    this.procurementService.loadEvaluationSummary(tender.id).subscribe({
      next: (summary) => {
        this.awardCandidates.set(summary.bids ?? []);
        if (summary.bids?.length > 0) {
          this.awardForm.patchValue({ winningBidId: summary.bids[0].bidId });
        }
      }
    });
  }

  closeAwardModal(): void {
    this.isAwardModalOpen.set(false);
    this.selectedTenderForAward.set(null);
  }

  openAssignmentModal(tender: Tender): void {
    this.tenderService.error.set(null);
    this.selectedTenderForAssignment.set(tender);
    this.selectedEvaluatorId.set(null);
    this.criteria.set([]);
    this.assignedEvaluators.set([]);
    this.isAssignmentModalOpen.set(true);

    this.tenderService.getEvaluators().subscribe((result) => this.evaluators.set(result));
    this.tenderService.getAssignedEvaluators(tender.id).subscribe((result) => this.assignedEvaluators.set(result));
    this.tenderService.getTenderCriteria(tender.id).subscribe((result) => this.criteria.set(result));
  }

  closeAssignmentModal(): void {
    this.isAssignmentModalOpen.set(false);
    this.selectedTenderForAssignment.set(null);
  }

  assignEvaluator(): void {
    const tender = this.selectedTenderForAssignment();
    const evaluatorId = this.selectedEvaluatorId();
    if (!tender || !evaluatorId) return;

    this.tenderService.assignEvaluator(tender.id, evaluatorId).subscribe({
      next: () => {
        this.tenderService.getAssignedEvaluators(tender.id).subscribe((res) => this.assignedEvaluators.set(res));
        this.selectedEvaluatorId.set(null);
        this.showNotice('Evaluator assigned and notified.');
      }
    });
  }

  unassignEvaluator(tenderId: number, evaluatorId: number): void {
    this.tenderService.unassignEvaluator(tenderId, evaluatorId).subscribe({
      next: () => {
        this.assignedEvaluators.update((list) => list.filter((e) => e.id !== evaluatorId));
      }
    });
  }

  openCriteriaModal(tender: Tender): void {
    this.tenderService.error.set(null);
    this.selectedTenderForCriteria.set(tender);
    this.tenderService.getTenderCriteria(tender.id).subscribe((criteria) => this.criteria.set(criteria));
    this.criteriaForm.reset({
      criteriaName: '',
      description: '',
      weightPercentage: 0,
      maxScore: 100
    });
    this.isCriteriaModalOpen.set(true);
  }

  closeCriteriaModal(): void {
    this.isCriteriaModalOpen.set(false);
    this.selectedTenderForCriteria.set(null);
  }

  createCriteria(): void {
    const tender = this.selectedTenderForCriteria();
    if (!tender) return;
    if (this.criteriaForm.invalid) {
      this.criteriaForm.markAllAsTouched();
      return;
    }

    const formValue = this.criteriaForm.getRawValue();
    const criteriaName = String(formValue.criteriaName ?? '').trim();
    const description = String(formValue.description ?? '').trim();
    const weightPercentage = Number(formValue.weightPercentage);
    const maxScore = Number(formValue.maxScore);

    if (!criteriaName || !description) {
      this.tenderService.error.set('Criterion name and description are required.');
      return;
    }
    if (weightPercentage > this.remainingCriteriaWeight()) {
      this.tenderService.error.set(
        `The criterion weight cannot exceed the remaining ${this.remainingCriteriaWeight()}%.`
      );
      return;
    }

    this.tenderService
      .createEvaluationCriteria({
        tenderId: tender.id,
        criteriaName,
        description,
        weightPercentage,
        maxScore
      })
      .subscribe({
        next: () => {
          this.tenderService.getTenderCriteria(tender.id).subscribe((criteria) => this.criteria.set(criteria));
          this.criteriaForm.reset({ criteriaName: '', description: '', weightPercentage: 0, maxScore: 100 });
          this.showNotice('Evaluation criterion added.');
        }
      });
  }

  deleteCriterion(tenderId: number, criterionId: number): void {
    this.tenderService.deleteEvaluationCriteria(criterionId).subscribe({
      next: () => {
        this.criteria.update((list) => list.filter((c) => c.id !== criterionId));
      }
    });
  }

  // --- File Handling ---

  onFileSelected(event: Event): void {
    const files = (event.target as HTMLInputElement).files;
    if (files && files.length > 0) {
      this.stagedFiles.update((current) => [...current, ...Array.from(files)]);
    }
  }

  removeFile(index: number): void {
    this.stagedFiles.update((current) => current.filter((_, idx) => idx !== index));
  }

  // --- Actions ---

  saveTender(): void {
    if (this.tenderForm.invalid) {
      this.tenderForm.markAllAsTouched();
      return;
    }

    const command = this.tenderForm.getRawValue();
    if (command.submissionDeadline) {
      const date = new Date(command.submissionDeadline);
      date.setUTCHours(23, 59, 59, 999);
      command.submissionDeadline = date.toISOString();
    }

    const files = this.stagedFiles();

    if (this.isEditing() && this.editingTenderId()) {
      const id = this.editingTenderId()!;
      this.tenderService.updateTender(id, command).subscribe({
        next: () => {
          if (files.length > 0) {
            forkJoin(files.map((f) => this.tenderService.uploadTenderDocument(id, f))).subscribe({
              next: () => {
                this.closeFormModal();
                this.loadTenders();
                this.showNotice('Tender and documents updated.');
              }
            });
          } else {
            this.closeFormModal();
            this.loadTenders();
            this.showNotice('Tender updated.');
          }
        }
      });
    } else {
      this.tenderService.createTenderWithDocuments(command, files).subscribe({
        next: () => {
          this.closeFormModal();
          this.loadTenders();
          this.showNotice('Draft tender created.');
        }
      });
    }
  }

  publish(id: number): void {
    if (confirm('Are you sure you want to publish this tender to bidders?')) {
      this.tenderService.publishTender(id).subscribe({
        next: () => this.showNotice('Tender published and bidders notified.')
      });
    }
  }

  startEvaluation(id: number): void {
    if (confirm('Transition this tender to evaluation phase?')) {
      this.tenderService.startEvaluation(id).subscribe({
        next: () => this.showNotice('Tender moved to Under Evaluation.')
      });
    }
  }

  confirmAward(): void {
    if (this.awardForm.invalid || !this.selectedTenderForAward()) return;
    const { winningBidId, remarks } = this.awardForm.getRawValue();

    this.tenderService
      .awardTender(this.selectedTenderForAward()!.id, Number(winningBidId), remarks || '')
      .subscribe({
        next: () => {
          this.closeAwardModal();
          this.loadTenders();
          this.showNotice('Tender awarded and participants notified.');
        }
      });
  }

  closeTender(id: number): void {
    if (confirm('Are you sure you want to close this tender?')) {
      this.tenderService.closeTender(id).subscribe({
        next: () => this.showNotice('Tender closed.')
      });
    }
  }

  deleteTender(id: number): void {
    if (confirm('Are you sure you want to delete this draft tender?')) {
      this.tenderService.deleteTender(id).subscribe({
        next: () => this.showNotice('Draft tender deleted.')
      });
    }
  }

  private showNotice(message: string): void {
    this.actionSuccess.set(message);
    setTimeout(() => this.actionSuccess.set(null), 4000);
  }
}
