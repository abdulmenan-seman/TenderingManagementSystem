import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TenderService } from '../../../core/services/tender.service';
import { BidService } from '../../../core/services/bid.service';
import { Tender, TenderStatus } from '../../../core/models/tender.model';

@Component({
  selector: 'app-tenders',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    CurrencyPipe,
    DatePipe
  ],
  templateUrl: './tenders.component.html'
})
export class TendersComponent implements OnInit {
  readonly tenderService = inject(TenderService);
  private readonly bidService = inject(BidService);

  readonly pageNumber = signal(1);
  readonly pageSize = signal(9);
  readonly searchTerm = signal('');
  readonly detailTender = signal<Tender | null>(null);

  private readonly bidTenderIds = computed(
    () => new Set(this.bidService.bids().map((bid) => bid.tenderId))
  );

  readonly filteredTenders = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const list = this.tenderService.tenders();
    if (!term) return list;
    return list.filter(
      (t) =>
        t.title.toLowerCase().includes(term) ||
        t.referenceNumber.toLowerCase().includes(term) ||
        (t.description ?? '').toLowerCase().includes(term)
    );
  });

  ngOnInit(): void {
    this.loadPublishedTenders();
    this.bidService.loadMine().subscribe();
  }

  loadPublishedTenders(): void {
    this.tenderService
      .getTenders(this.pageNumber(), this.pageSize(), TenderStatus.Published)
      .subscribe();
  }

  onSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  changePage(newPage: number): void {
    this.pageNumber.set(newPage);
    this.loadPublishedTenders();
  }

  hasSubmittedBid(tenderId: number): boolean {
    return this.bidTenderIds().has(tenderId);
  }

  openDetails(tender: Tender): void {
    this.detailTender.set(tender);
    this.tenderService.getTenderById(tender.id).subscribe({
      next: (full) => this.detailTender.set(full)
    });
  }

  closeDetails(): void {
    this.detailTender.set(null);
  }

  downloadDocument(event: Event, filePath: string, fileName: string): void {
    event.preventDefault();
    this.tenderService.downloadTenderDocument(filePath, fileName);
  }
}
