import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule],
  templateUrl: './hero.html',
  styleUrl: './hero.scss'
})
export class HeroComponent {
  readonly highlights = [
    { value: '100%', label: 'Digital Workflow' },
    { value: '4 Roles', label: 'Role-Based Access' },
    { value: 'Encrypted', label: 'Document Vault' },
    { value: 'Audit-Ready', label: 'Transparent Scoring' }
  ];

  scrollToTenders(): void {
    document.getElementById('active-tenders')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
