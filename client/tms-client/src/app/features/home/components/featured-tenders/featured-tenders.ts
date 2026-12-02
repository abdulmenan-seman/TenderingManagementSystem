import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { catchError, of } from 'rxjs';
import { TenderService } from '../../../../core/services/tender.service';
import { AuthService } from '../../../../core/services/auth';
import { Tender } from '../../../../core/models/tender.model';

@Component({
  selector: 'app-featured-tenders',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, CurrencyPipe, DatePipe],
  templateUrl: './featured-tenders.html',
  styleUrls: ['./featured-tenders.scss']
})
export class FeaturedTendersComponent implements OnInit {
  private readonly tenderService = inject(TenderService);
  readonly authService = inject(AuthService);

  readonly tenders = signal<Tender[]>([]);
  readonly isLoading = signal(true);
  readonly searchQuery = signal('');

  readonly filteredTenders = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return this.tenders();
    return this.tenders().filter(
      (tender) =>
        tender.title.toLowerCase().includes(query) ||
        tender.referenceNumber.toLowerCase().includes(query)
    );
  });

  ngOnInit(): void {
    this.loadPublicTenders();
  }

  loadPublicTenders(): void {
    this.isLoading.set(true);
    this.tenderService
      .getPublicTenders(1, 6)
      .pipe(catchError(() => of({ items: [], pageNumber: 1, pageSize: 6, totalCount: 0, totalPages: 0 })))
      .subscribe((res) => {
        this.tenders.set(res.items ?? []);
        this.isLoading.set(false);
      });
  }

  onSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }
}
