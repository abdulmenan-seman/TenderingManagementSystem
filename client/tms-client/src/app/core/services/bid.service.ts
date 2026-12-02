import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, forkJoin, of, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Bid,
  BidderProfile,
  BidderResult,
  UpdateBidderProfileRequest
} from '../models/bid.model';
import { AuthService } from './auth';

@Injectable({ providedIn: 'root' })
export class BidService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiBase = environment.apiUrl?.replace(/\/$/, '') || 'http://localhost:5293/api/v1';
  private readonly apiUrl = `${this.apiBase}/bids`;

  readonly bids = signal<Bid[]>([]);
  readonly results = signal<BidderResult[]>([]);
  readonly profile = signal<BidderProfile | null>(null);
  readonly loading = signal(false);
  readonly savingProfile = signal(false);
  readonly error = signal<string | null>(null);

  submitBid(
    tenderId: number,
    amount: number,
    files: File[],
    documentType: string = 'TechnicalProposal'
  ): Observable<Bid> {
    this.loading.set(true);
    this.error.set(null);

    return this.http
      .post<{ bidId: number }>(this.apiUrl, {
        tenderId,
        supplierId: 0,
        financialProposalAmount: amount
      })
      .pipe(
        switchMap(({ bidId }) =>
          files.length
            ? forkJoin(files.map((file) => this.uploadDocument(bidId, file, documentType))).pipe(
                switchMap(() => this.loadAndFindMineBid(bidId))
              )
            : this.loadAndFindMineBid(bidId)
        ),
        tap({
          next: () => this.loading.set(false),
          error: (err: HttpErrorResponse) => {
            this.loading.set(false);
            this.error.set(this.extractError(err, 'Failed to submit bid.'));
          }
        })
      );
  }

  private loadAndFindMineBid(bidId: number): Observable<Bid> {
    return this.loadMine().pipe(
      switchMap((bids) => {
        const bid = bids.find((item) => item.id === bidId);
        return bid ? of(bid) : of({} as Bid);
      })
    );
  }

  uploadDocument(
    bidId: number,
    file: File,
    documentType = 'SupportingDocument'
  ): Observable<{ documentId: number }> {
    const form = new FormData();
    form.append('documentType', documentType);
    form.append('file', file, file.name);
    return this.http.post<{ documentId: number }>(`${this.apiUrl}/${bidId}/documents`, form).pipe(
      catchError((err: HttpErrorResponse) => {
        this.error.set(this.extractError(err, 'Failed to upload document.'));
        return throwError(() => err);
      })
    );
  }

  loadMine(): Observable<Bid[]> {
    this.loading.set(true);
    this.error.set(null);
    return this.http.get<Bid[]>(`${this.apiUrl}/mine`).pipe(
      tap({
        next: (bids) => {
          this.bids.set(bids ?? []);
          this.loading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.error.set(this.extractError(err, 'Failed to load your bids.'));
          this.loading.set(false);
        }
      })
    );
  }

  loadResults(): Observable<BidderResult[]> {
    this.loading.set(true);
    this.error.set(null);
    return this.http.get<BidderResult[]>(`${this.apiUrl}/results`).pipe(
      tap({
        next: (results) => {
          this.results.set(results ?? []);
          this.loading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.error.set(this.extractError(err, 'Failed to load tender results.'));
          this.loading.set(false);
        }
      })
    );
  }

  loadProfile(): Observable<BidderProfile> {
    this.loading.set(true);
    this.error.set(null);
    return this.http.get<BidderProfile>(`${this.apiUrl}/profile`).pipe(
      tap({
        next: (profile) => {
          this.profile.set(profile);
          this.loading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.error.set(this.extractError(err, 'Failed to load company profile.'));
          this.loading.set(false);
        }
      })
    );
  }

  updateProfile(payload: UpdateBidderProfileRequest): Observable<BidderProfile> {
    this.savingProfile.set(true);
    this.error.set(null);
    return this.http.put<BidderProfile>(`${this.apiUrl}/profile`, payload).pipe(
      tap({
        next: (updated) => {
          this.profile.set(updated);
          this.savingProfile.set(false);
          const current = this.authService.currentUser();
          if (current) {
            const nextUser = {
              ...current,
              fullName: updated.fullName,
              companyName: updated.companyName
            };
            this.authService.currentUser.set(nextUser);
            localStorage.setItem('user_info', JSON.stringify(nextUser));
          }
        },
        error: (err: HttpErrorResponse) => {
          this.savingProfile.set(false);
          this.error.set(this.extractError(err, 'Failed to update company profile.'));
        }
      })
    );
  }

  withdraw(bidId: number): Observable<void> {
    this.error.set(null);
    return this.http.delete<void>(`${this.apiUrl}/${bidId}`).pipe(
      tap({
        next: () => this.bids.update((bids) => bids.filter((bid) => bid.id !== bidId)),
        error: (err: HttpErrorResponse) =>
          this.error.set(this.extractError(err, 'Failed to withdraw bid.'))
      })
    );
  }

  download(documentPath: string, fileName: string): void {
    const url = `${this.apiBase.replace(/\/api\/v1$/, '')}${documentPath}`;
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
    return (
      err?.error?.detail ||
      err?.error?.error ||
      err?.error?.title ||
      fallback
    );
  }
}
