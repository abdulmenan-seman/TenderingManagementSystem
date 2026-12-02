import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-solutions',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <section id="solutions" class="scroll-mt-20 py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-brand-bg/70">
      <div class="max-w-7xl mx-auto space-y-10">
        <div class="text-center max-w-2xl mx-auto space-y-2">
          <span class="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-brand-blue uppercase">
            <mat-icon class="!w-4 !h-4 !text-base">layers</mat-icon>
            <span>Procurement Solutions</span>
          </span>
          <h2 class="text-3xl sm:text-4xl font-extrabold text-[#1b4380] tracking-tight">
            Built for Every Role in Tendering
          </h2>
          <p class="text-sm sm:text-base text-brand-muted">
            Dedicated workflows for procurement officers, bidding companies, evaluation committees, and system administrators.
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          @for (item of solutions; track item.title) {
            <div class="bg-white rounded-2xl p-6 border border-teal-100 shadow-sm hover:shadow-md transition-shadow space-y-3">
              <div class="w-11 h-11 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-brand-green">
                <mat-icon>{{ item.icon }}</mat-icon>
              </div>
              <h3 class="text-base font-bold text-[#1b4380]">{{ item.title }}</h3>
              <p class="text-xs sm:text-sm text-brand-muted leading-relaxed">{{ item.description }}</p>
            </div>
          }
        </div>
      </div>
    </section>
  `
})
export class SolutionsComponent {
  readonly solutions = [
    {
      icon: 'post_add',
      title: 'Tender Authoring',
      description: 'Draft procurement notices, attach official technical documents, and publish directly to verified suppliers.'
    },
    {
      icon: 'business_center',
      title: 'Supplier Bidding',
      description: 'Vendors register company profiles, download tender specifications, and submit documented proposals before deadlines.'
    },
    {
      icon: 'rule',
      title: 'Weighted Evaluation',
      description: 'Define weighted scoring criteria, assign evaluators, and review technical and financial compliance consistently.'
    },
    {
      icon: 'verified',
      title: 'Governance & Awards',
      description: 'Enforce role-based permissions, maintain full audit traceability, and finalize contract awards transparently.'
    }
  ];
}
