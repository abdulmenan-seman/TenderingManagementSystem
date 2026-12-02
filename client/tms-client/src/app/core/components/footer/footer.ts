import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule],
  templateUrl: './footer.html'
})
export class FooterComponent {
  private readonly router = inject(Router);
  readonly currentYear = new Date().getFullYear();

  readonly quickLinks = [
    { label: 'Home', fragment: 'home' },
    { label: 'Active Tenders', fragment: 'active-tenders' },
    { label: 'Solutions', fragment: 'solutions' },
    { label: 'About Us', fragment: 'about-us' },
    { label: 'Contact', fragment: 'contact' }
  ];

  navigateToSection(fragment: string): void {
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
}
