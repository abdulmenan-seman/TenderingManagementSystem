import { Routes } from '@angular/router';
import { roleGuard, authGuard, guestGuard } from './core/guards/auth-guard';
import { UserManagementComponent } from './features/admin/components/user-management/user-management';
import { AssignedTendersComponent } from './features/evaluator/assigned-tenders/assigned-tenders.component';
import { BidEvaluationComponent } from './features/evaluator/bid-evaluation/bid-evaluation.component';
import { 
  EvaluatorReportsComponent, 
  EvaluatorNotificationsComponent, 
  EvaluatorComplianceComponent 
} from './features/evaluator/evaluator-modules/evaluator-modules.component';

export const routes: Routes = [
  // Home route
  { 
    path: 'app-home', 
    loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent) 
  },
  { 
    path: '', 
    redirectTo: 'app-home', 
    pathMatch: 'full' 
  },

  // Auth routes (protected by guestGuard so logged in users are redirected to dashboard)
  { 
    path: 'auth/login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/login/login').then(m => m.LoginComponent) 
  },
  { 
    path: 'auth/register', 
    canActivate: [guestGuard], 
    loadComponent: () => import('./features/auth/pages/register/register').then(m => m.RegisterComponent) 
  },

  // 1. Admin Dashboard
  {
    path: 'dashboard/admin',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['Admin'] },
    loadComponent: () => import('./features/dashboards/admin-dashboard/admin-dashboard').then(m => m.AdminDashboardComponent),
    children: [
      { path: '', redirectTo: 'overview', pathMatch: 'full' },
      {
        path: 'overview',
        title: 'Admin Overview',
        loadComponent: () => import('./features/admin/components/admin-overview/admin-overview.component').then(m => m.AdminOverviewComponent)
      },
      {
        path: 'tenders',
        title: 'Tender Management',
        loadComponent: () => import('./features/tender/components/tender-management/tender-management').then(m => m.TenderManagementComponent)
      },
      {
        path: 'bids',
        title: 'Submitted Bids',
        loadComponent: () => import('./features/procurement/components/procurement-bids/procurement-bids.component').then(m => m.ProcurementBidsComponent)
      },
      {
        path: 'users',
        component: UserManagementComponent,
        title: 'User Management'
      },
      {
        path: 'reports',
        title: 'Governance Reports',
        loadComponent: () => import('./features/admin/components/admin-reports/admin-reports.component').then(m => m.AdminReportsComponent)
      },
      {
        path: 'settings',
        title: 'Account Settings',
        loadComponent: () => import('./features/procurement/components/procurement-settings/procurement-settings.component').then(m => m.ProcurementSettingsComponent)
      }
    ]
  },

  // 2. Bidder / Supplier Dashboard
  {
    path: 'dashboard/bidder',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['Bidder'] },
    loadComponent: () => import('./features/dashboards/bidder-dashboard/bidder-dashboard').then(m => m.BidderDashboardComponent),
    // Child routes for bidder dashboard are defined within the BidderDashboardComponent using RouterOutlet
    children: [
      {
        path: '',
        redirectTo: 'overview',
        pathMatch: 'full'
      },
      {
        path: 'overview',
        title: 'Bidder Overview',
        loadComponent: () => import('./features/bidder/overview/bidder-overview.component').then(m => m.BidderOverviewComponent)
      },
      {
        path: 'tenders',
        title: 'Available Tenders',
        loadComponent: () => import('./features/bidder/Tenders/tenders.component').then(m => m.TendersComponent)
      },
      {
        path: 'bids/new',
        title: 'Submit Bid',
        loadComponent: () => import('./features/bidder/bids/new-bid.component').then(m => m.NewBidComponent)
      },
      {
        path: 'my-bids',
        title: 'My Bids',
        loadComponent: () => import('./features/bidder/bids/my-bids.component').then(m => m.MyBidsComponent)
      },
      {
        path: 'results',
        title: 'Tender Results',
        loadComponent: () => import('./features/bidder/results/bidder-results.component').then(m => m.BidderResultsComponent)
      },
      {
        path: 'profile',
        title: 'Company Profile',
        loadComponent: () => import('./features/bidder/profile/bidder-profile.component').then(m => m.BidderProfileComponent)
      },
      {
        path: 'support',
        title: 'Vendor Support',
        loadComponent: () => import('./features/bidder/support/bidder-support.component').then(m => m.BidderSupportComponent)
      }
    ]
    
  },

  // 3. Procurement / Tender Officer Dashboard
  {
    path: 'dashboard/procurement',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['TenderOfficer', 'Admin'] },
    loadComponent: () => import('./features/dashboards/procurement-dashboard/procurement-dashboard').then(m => m.ProcurementDashboardComponent),
    children: [
      {
        path: '',
        redirectTo: 'overview',
        pathMatch: 'full'
      },
      {
        path: 'overview',
        title: 'Procurement Overview',
        loadComponent: () => import('./features/procurement/components/procurement-overview/procurement-overview').then(m => m.ProcurementOverviewComponent)
      },
      {
        path: 'tenders',
        title: 'Tender Management',
        loadComponent: () => import('./features/tender/components/tender-management/tender-management').then(m => m.TenderManagementComponent)
      },
      {
        path: 'bids',
        title: 'Submitted Bids',
        loadComponent: () => import('./features/procurement/components/procurement-bids/procurement-bids.component').then(m => m.ProcurementBidsComponent)
      },
      {
        path: 'evaluation',
        title: 'Evaluation & Scoring',
        loadComponent: () => import('./features/procurement/components/procurement-evaluation/procurement-evaluation.component').then(m => m.ProcurementEvaluationComponent)
      },
      {
        path: 'awards',
        title: 'Contract Awards',
        loadComponent: () => import('./features/procurement/components/procurement-awards/procurement-awards.component').then(m => m.ProcurementAwardsComponent)
      },
      {
        path: 'reports',
        title: 'Procurement Reports',
        loadComponent: () => import('./features/procurement/components/procurement-reports/procurement-reports.component').then(m => m.ProcurementReportsComponent)
      },
      {
        path: 'settings',
        title: 'Account Settings',
        loadComponent: () => import('./features/procurement/components/procurement-settings/procurement-settings.component').then(m => m.ProcurementSettingsComponent)
      }
    ]
  },

  // 4. Evaluator Dashboard
  {
    path: 'dashboard/evaluator',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['Evaluator', 'Admin'] },
    loadComponent: () => import('./features/dashboards/evaluation-dashboard/evaluation-dashboard').then(m => m.EvaluationDashboardComponent),
    children: [
      // 
      { path: 'assigned-tenders', component: AssignedTendersComponent },
      { path: 'bid-evaluation', component: BidEvaluationComponent },
      { path: 'reports', component: EvaluatorReportsComponent },
      { path: 'notifications', component: EvaluatorNotificationsComponent },
      { path: 'compliance', component: EvaluatorComplianceComponent }
    ]
  },

  {
    path: '**',
    redirectTo: 'app-home'
  }
];