import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { AuthService } from '../../../core/services/auth';

export interface PublicNavLink {
  label: string;
  fragment: string;
  icon: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatDividerModule
  ],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss'
})
export class NavbarComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly isMobileMenuOpen = signal(false);

  readonly navLinks: PublicNavLink[] = [
    { label: 'Home', fragment: 'home', icon: 'home' },
    { label: 'Active Tenders', fragment: 'active-tenders', icon: 'assignment' },
    { label: 'Solutions', fragment: 'solutions', icon: 'layers' },
    { label: 'About Us', fragment: 'about-us', icon: 'info' },
    { label: 'Contact', fragment: 'contact', icon: 'mail' }
  ];

  navigateToSection(fragment: string): void {
    this.isMobileMenuOpen.set(false);
    const currentPath = this.router.url.split('#')[0].split('?')[0];

    if (currentPath === '/app-home' || currentPath === '/') {
      const target = document.getElementById(fragment);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }

    this.router.navigate(['/app-home'], { fragment });
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  onLogout(): void {
    this.closeMobileMenu();
    this.authService.logout();
  }

  goToDashboard(): void {
    this.closeMobileMenu();
    this.authService.navigateToDashboard();
  }
}
