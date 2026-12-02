import { Component, OnInit, effect, inject } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ProcurementService } from '../../../../core/services/procurement.service';
import { AuthService } from '../../../../core/services/auth';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-procurement-overview',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, CurrencyPipe, DatePipe],
  templateUrl: './procurement-overview.html',
  styleUrls: ['./procurement-overview.scss']
})
export class ProcurementOverviewComponent implements OnInit {
  readonly procurementService = inject(ProcurementService);
  readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  constructor() {
    effect(() => {
      const toast = this.notificationService.latestToast();
      if (toast) {
        this.procurementService.loadOverview().subscribe();
      }
    });
  }

  ngOnInit(): void {
    this.procurementService.loadOverview().subscribe();
  }
}
