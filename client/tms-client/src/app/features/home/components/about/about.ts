import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule],
  templateUrl: './about.html',
  styleUrl: './about.scss'
})
export class AboutComponent {
  readonly pillars = [
    {
      icon: 'visibility',
      title: 'Transparency',
      description: 'Clear publication timelines and structured evaluation criteria keep every procurement cycle fair.'
    },
    {
      icon: 'gavel',
      title: 'Compliance',
      description: 'Role-enforced access ensures officers, evaluators, and bidders act strictly within their authority.'
    },
    {
      icon: 'bolt',
      title: 'Efficiency',
      description: 'Centralized documents and digital submissions eliminate paper bottlenecks and manual tracking.'
    },
    {
      icon: 'shield',
      title: 'Security',
      description: 'Authenticated access and protected bid records safeguard sensitive commercial proposals.'
    }
  ];
}
