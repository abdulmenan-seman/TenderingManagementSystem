import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BidDocument } from '../models/bid.model';

export interface OverviewRecentTender {
  id: number;
  referenceNumber: string;
  title: string;
  estimatedBudget: number;
  submissionDeadline: string;
  status: string;
}

export interface OverviewRecentBid {
  id: number;
  tenderId: number;
  tenderReferenceNumber: string;
  tenderTitle: string;
  financialProposalAmount: number;
  status: string;
  submissionDate: string;
}

export interface ProcurementOverview {
  totalTenders: number;
  draftCount: number;
  publishedCount: number;
  underEvaluationCount: number;
  awardedCount: number;
  closedCount: number;
  totalEstimatedBudget: number;
  totalBids: number;
  pendingEvaluations: number;
  recentTenders: OverviewRecentTender[];
  recentBids: OverviewRecentBid[];
}

export interface OfficerBid {
  id: number;
  tenderId: number;
  tenderReferenceNumber: string;
  tenderTitle: string;
  tenderStatus: string;
  supplierId: number;
  supplierName: string;
  supplierEmail: string;
  companyName: string;
  financialProposalAmount: number;
  submissionDate: string;
  status: string;
  documents: BidDocument[];
}

export interface EvaluationCriterionSummary {
  id: number;
  criteriaName: string;
  description: string;
  weightPercentage: number;
  maxScore: number;
}

export interface BidScoreSummary {
  bidId: number;
  supplierId: number;
  companyName: string;
  financialProposalAmount: number;
  submissionDate: string;
  status: string;
  evaluatorCount: number;
  evaluationsCount: number;
  weightedScore: number;
}

export interface TenderEvaluationSummary {
  tenderId: number;
  referenceNumber: string;
  title: string;
  status: string;
  estimatedBudget: number;
  criteria: EvaluationCriterionSummary[];
  bids: BidScoreSummary[];
  finalResult: {
    id: number;
    winningBidId: number;
    awardedAmount: number;
    awardedAt: string;
    summaryNotes?: string | null;
  } | null;
}

export interface TenderAwardItem {
  id: number;
  tenderId: number;
  tenderReferenceNumber: string;
  tenderTitle: string;
  estimatedBudget: number;
  winningBidId: number;
  winningCompanyName: string;
  awardedAmount: number;
  awardedAt: string;
  summaryNotes?: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class ProcurementService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = environment.apiUrl?.replace(/\/$/, '') || 'http://localhost:5293/api/v1';

  readonly overview = signal<ProcurementOverview | null>(null);
  readonly bids = signal<OfficerBid[]>([]);
  readonly evaluationSummary = signal<TenderEvaluationSummary | null>(null);
  readonly awards = signal<TenderAwardItem[]>([]);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);

  loadOverview(): Observable<ProcurementOverview> {
    this.isLoading.set(true);
    this.error.set(null);
    return this.http.get<ProcurementOverview>(`${this.apiBase}/tenders/overview`).pipe(
      tap({
        next: (data) => {
          this.overview.set(data);
          this.isLoading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.isLoading.set(false);
          this.error.set(this.extractError(err, 'Failed to load procurement overview.'));
        }
      })
    );
  }

  loadBids(tenderId?: number, status?: string): Observable<OfficerBid[]> {
    this.isLoading.set(true);
    this.error.set(null);
    let params = new HttpParams();
    if (tenderId && tenderId > 0) params = params.set('tenderId', tenderId.toString());
    if (status) params = params.set('status', status);

    return this.http.get<OfficerBid[]>(`${this.apiBase}/bids`, { params }).pipe(
      tap({
        next: (items) => {
          this.bids.set(items ?? []);
          this.isLoading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.isLoading.set(false);
          this.error.set(this.extractError(err, 'Failed to load submitted bids.'));
        }
      })
    );
  }

  updateBidStatus(bidId: number, status: string): Observable<{ id: number; status: string }> {
    this.error.set(null);
    return this.http
      .patch<{ id: number; status: string }>(`${this.apiBase}/bids/${bidId}/status`, { status })
      .pipe(
        tap({
          next: (res) => {
            this.bids.update((items) =>
              items.map((item) => (item.id === bidId ? { ...item, status: res.status } : item))
            );
          },
          error: (err: HttpErrorResponse) =>
            this.error.set(this.extractError(err, 'Failed to update bid status.'))
        })
      );
  }

  loadEvaluationSummary(tenderId: number): Observable<TenderEvaluationSummary> {
    this.isLoading.set(true);
    this.error.set(null);
    return this.http
      .get<TenderEvaluationSummary>(`${this.apiBase}/bid-evaluations/tender/${tenderId}/summary`)
      .pipe(
        tap({
          next: (summary) => {
            this.evaluationSummary.set(summary);
            this.isLoading.set(false);
          },
          error: (err: HttpErrorResponse) => {
            this.isLoading.set(false);
            this.error.set(this.extractError(err, 'Failed to load evaluation summary.'));
          }
        })
      );
  }

  finalizeResult(tenderId: number, winningBidId: number, remarks: string): Observable<unknown> {
    this.error.set(null);
    return this.http
      .post(`${this.apiBase}/bid-evaluations/finalize-result`, {
        tenderId,
        winningBidId,
        awardedByOfficerId: 0,
        remarks
      })
      .pipe(
        tap({
          error: (err: HttpErrorResponse) =>
            this.error.set(this.extractError(err, 'Failed to finalize tender award.'))
        })
      );
  }

  loadAwards(): Observable<TenderAwardItem[]> {
    this.isLoading.set(true);
    this.error.set(null);
    return this.http.get<TenderAwardItem[]>(`${this.apiBase}/bid-evaluations/awards`).pipe(
      tap({
        next: (items) => {
          this.awards.set(items ?? []);
          this.isLoading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.isLoading.set(false);
          this.error.set(this.extractError(err, 'Failed to load award records.'));
        }
      })
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<{ message: string }> {
    this.error.set(null);
    return this.http
      .post<{ message: string }>(`${this.apiBase}/auth/change-password`, {
        currentPassword,
        newPassword
      })
      .pipe(
        tap({
          error: (err: HttpErrorResponse) =>
            this.error.set(this.extractError(err, 'Failed to update password.'))
        })
      );
  }

  downloadBidDocument(documentPath: string, fileName: string): void {
    const rootUrl = this.apiBase.replace(/\/api\/v1$/, '');
    this.http.get(`${rootUrl}${documentPath}`, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = fileName;
        anchor.click();
        URL.revokeObjectURL(url);
      },
      error: (err: HttpErrorResponse) =>
        this.error.set(this.extractError(err, 'Failed to download bid document.'))
    });
  }

  private extractError(err: HttpErrorResponse, fallback: string): string {
    if (Array.isArray(err.error) && err.error.length > 0) {
      const descriptions = err.error
        .map((item: { description?: string }) => item?.description)
        .filter((d): d is string => Boolean(d));
      if (descriptions.length > 0) return descriptions.join(' ');
    }
    return err?.error?.detail || err?.error?.error || err?.error?.title || fallback;
  }
}
