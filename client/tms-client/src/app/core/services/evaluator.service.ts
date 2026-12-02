import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AssignedTenderSummary {
  id: number;
  referenceNumber: string;
  title: string;
  description: string;
  estimatedBudget: number;
  submissionDeadline: string;
  status: string;
  bidCount: number;
  documentCount: number;
}

export interface EvaluatorCriterion {
  id: number;
  criteriaName: string;
  description: string;
  weightPercentage: number;
  maxScore: number;
}

export interface EvaluatorWorkspaceDoc {
  id: number;
  documentType?: string;
  fileName: string;
  filePath: string;
  uploadedAt: string;
}

export interface EvaluatorBidScore {
  id: number;
  criteriaId: number;
  score: number;
  remarks: string;
  evaluatedAt: string;
}

export interface EvaluatorWorkspaceBid {
  id: number;
  tenderId: number;
  supplierId: number;
  companyName: string;
  financialProposalAmount: number;
  submissionDate: string;
  status: string;
  documents: EvaluatorWorkspaceDoc[];
  myWeightedScore: number;
  myScores: EvaluatorBidScore[];
}

export interface EvaluatorWorkspace {
  tender: {
    id: number;
    referenceNumber: string;
    title: string;
    description: string;
    estimatedBudget: number;
    submissionDeadline: string;
    status: string;
    documents: EvaluatorWorkspaceDoc[];
  };
  criteria: EvaluatorCriterion[];
  bids: EvaluatorWorkspaceBid[];
}

export interface EvaluatorReportRow {
  id: number;
  tenderId: number;
  tenderReferenceNumber: string;
  tenderTitle: string;
  tenderStatus: string;
  bidId: number;
  companyName: string;
  criteriaName: string;
  weightPercentage: number;
  maxScore: number;
  assignedScore: number;
  remarks: string;
  evaluatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class EvaluatorService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = environment.apiUrl?.replace(/\/$/, '') || 'http://localhost:5293/api/v1';

  readonly assignedTenders = signal<AssignedTenderSummary[]>([]);
  readonly workspace = signal<EvaluatorWorkspace | null>(null);
  readonly myReports = signal<EvaluatorReportRow[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  loadAssignedTenders(): Observable<AssignedTenderSummary[]> {
    this.loading.set(true);
    this.error.set(null);
    return this.http.get<AssignedTenderSummary[]>(`${this.apiBase}/tenders/assigned-to-me`).pipe(
      tap({
        next: (items) => {
          this.assignedTenders.set(items ?? []);
          this.loading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.error.set(this.extractError(err, 'Failed to load assigned tenders.'));
        }
      })
    );
  }

  getTenderCriteria(tenderId: number): Observable<EvaluatorCriterion[]> {
    return this.http.get<EvaluatorCriterion[]>(`${this.apiBase}/tenders/${tenderId}/evaluation-criteria`);
  }

  loadWorkspace(tenderId: number): Observable<EvaluatorWorkspace> {
    this.loading.set(true);
    this.error.set(null);
    return this.http
      .get<EvaluatorWorkspace>(`${this.apiBase}/bid-evaluations/tender/${tenderId}/evaluator-workspace`)
      .pipe(
        tap({
          next: (ws) => {
            this.workspace.set(ws);
            this.loading.set(false);
          },
          error: (err: HttpErrorResponse) => {
            this.loading.set(false);
            this.error.set(this.extractError(err, 'Failed to load tender evaluation workspace.'));
          }
        })
      );
  }

  submitScore(bidId: number, criteriaId: number, score: number, remarks: string): Observable<{ evaluationId: number }> {
    this.error.set(null);
    return this.http.post<{ evaluationId: number }>(`${this.apiBase}/bid-evaluations/score`, {
      bidId,
      criteriaId,
      evaluatorId: 0,
      score,
      remarks
    });
  }

  loadMyReports(): Observable<EvaluatorReportRow[]> {
    this.loading.set(true);
    this.error.set(null);
    return this.http.get<EvaluatorReportRow[]>(`${this.apiBase}/bid-evaluations/my-reports`).pipe(
      tap({
        next: (rows) => {
          this.myReports.set(rows ?? []);
          this.loading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.error.set(this.extractError(err, 'Failed to load evaluation reports.'));
        }
      })
    );
  }

  downloadDocument(filePath: string, fileName: string): void {
    const root = this.apiBase.replace(/\/api\/v1$/, '');
    const url = filePath.startsWith('http') ? filePath : `${root}${filePath}`;
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = objectUrl;
        anchor.download = fileName;
        anchor.click();
        URL.revokeObjectURL(objectUrl);
      },
      error: (err: HttpErrorResponse) =>
        this.error.set(this.extractError(err, 'Failed to download document.'))
    });
  }

  private extractError(err: HttpErrorResponse, fallback: string): string {
    return err?.error?.detail || err?.error?.error || err?.error?.title || fallback;
  }
}
