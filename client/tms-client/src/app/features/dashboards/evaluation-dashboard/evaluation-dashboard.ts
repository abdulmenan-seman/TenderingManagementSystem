import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../../../core/services/auth';
import { EvaluatorService } from '../../../core/services/evaluator.service';
import { NotificationBellComponent } from '../../../core/components/notification-bell/notification-bell';

interface DashboardCard {
  title: string;
  subtitle: string;
  icon: string;
  bgGradient: string;
  iconColor: string;
  route: string;
}

interface NavItem {
  label: string;
  icon: string;
  route: string;
}

@Component({
  selector: 'app-evaluation-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatTooltipModule,
    NotificationBellComponent
  ],
  templateUrl: './evaluation-dashboard.html',
  styleUrl: './evaluation-dashboard.scss'
})
export class EvaluationDashboardComponent implements OnInit {
  readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  readonly evaluatorService = inject(EvaluatorService);

  readonly currentUser = this.authService.currentUser;
  readonly isSidebarCollapsed = signal(false);
  readonly isMobileOpen = signal(false);

  readonly navItems: NavItem[] = [
    { label: 'Dashboard', icon: 'home', route: '/dashboard/evaluator' },
    { label: 'Assigned Tenders', icon: 'folder_open', route: '/dashboard/evaluator/assigned-tenders' },
    { label: 'Bid Evaluation', icon: 'fact_check', route: '/dashboard/evaluator/bid-evaluation' },
    { label: 'Reports', icon: 'assessment', route: '/dashboard/evaluator/reports' },
    { label: 'Notifications', icon: 'notifications', route: '/dashboard/evaluator/notifications' },
    { label: 'Compliance & Ethics', icon: 'gavel', route: '/dashboard/evaluator/compliance' }
  ];

  readonly dashboardCards: DashboardCard[] = [
    {
      title: 'Assigned Tenders',
      subtitle: 'View Assigned Tenders & Criteria',
      icon: 'folder_open',
      bgGradient: 'bg-sky-100',
      iconColor: 'text-blue-600',
      route: '/dashboard/evaluator/assigned-tenders'
    },
    {
      title: 'Bid Evaluation',
      subtitle: 'Score & Review Supplier Proposals',
      icon: 'fact_check',
      bgGradient: 'bg-blue-100',
      iconColor: 'text-blue-700',
      route: '/dashboard/evaluator/bid-evaluation'
    },
    {
      title: 'Reports',
      subtitle: 'Review & Export Your Submitted Scores',
      icon: 'assessment',
      bgGradient: 'bg-indigo-100',
      iconColor: 'text-indigo-700',
      route: '/dashboard/evaluator/reports'
    },
    {
      title: 'Notifications',
      subtitle: 'Live Assignments & System Alerts',
      icon: 'notifications_active',
      bgGradient: 'bg-amber-100',
      iconColor: 'text-amber-600',
      route: '/dashboard/evaluator/notifications'
    },
    {
      title: 'Compliance & Ethics',
      subtitle: 'Ensure Fair Evaluation & Audit Trail',
      icon: 'security',
      bgGradient: 'bg-emerald-100',
      iconColor: 'text-emerald-700',
      route: '/dashboard/evaluator/compliance'
    }
  ];

  ngOnInit(): void {
    this.evaluatorService.loadAssignedTenders().subscribe();
  }

  toggleSidebar(): void {
    this.isSidebarCollapsed.update((val) => !val);
  }

  toggleMobileSidebar(): void {
    this.isMobileOpen.update((val) => !val);
  }

  closeMobileSidebar(): void {
    this.isMobileOpen.set(false);
  }

  logout(): void {
    this.authService.logout();
  }

  isBaseDashboard(): boolean {
    return this.router.url === '/dashboard/evaluator';
  }
}
