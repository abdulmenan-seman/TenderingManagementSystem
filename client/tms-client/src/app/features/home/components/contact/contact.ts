import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <section id="contact" class="scroll-mt-20 py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-brand-bg/70">
      <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">

        <!-- Contact Details -->
        <div class="lg:col-span-5 space-y-5">
          <span class="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-brand-blue uppercase">
            <mat-icon class="!w-4 !h-4 !text-base">mail</mat-icon>
            <span>Contact Us</span>
          </span>
          <h2 class="text-3xl sm:text-4xl font-extrabold text-[#1b4380] tracking-tight">
            Procurement Support &amp; Inquiries
          </h2>
          <p class="text-sm sm:text-base text-brand-muted leading-relaxed">
            Need help with vendor registration, tender documents, or portal access? Reach out to our procurement support desk.
          </p>

          <div class="space-y-3 pt-2">
            <div class="flex items-center gap-3 p-4 rounded-xl bg-white border border-teal-100">
              <mat-icon class="text-brand-green">email</mat-icon>
              <div>
                <p class="text-xs font-semibold uppercase text-brand-muted">Email</p>
                <p class="text-sm font-bold text-[#1b4380]">procurement&#64;procurex.com</p>
              </div>
            </div>
            <div class="flex items-center gap-3 p-4 rounded-xl bg-white border border-teal-100">
              <mat-icon class="text-brand-blue">phone</mat-icon>
              <div>
                <p class="text-xs font-semibold uppercase text-brand-muted">Support Desk</p>
                <p class="text-sm font-bold text-[#1b4380]">+251 11 000 0000</p>
              </div>
            </div>
            <div class="flex items-center gap-3 p-4 rounded-xl bg-white border border-teal-100">
              <mat-icon class="text-[#1b4380]">schedule</mat-icon>
              <div>
                <p class="text-xs font-semibold uppercase text-brand-muted">Hours</p>
                <p class="text-sm font-bold text-[#1b4380]">Monday – Friday, 08:30 – 17:30</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Clean Contact Form -->
        <div class="lg:col-span-7 bg-white rounded-2xl border border-teal-100 p-6 sm:p-8 shadow-sm">
          @if (submitted()) {
            <div class="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
              <mat-icon class="!w-10 !h-10 !text-4xl text-brand-green">check_circle</mat-icon>
              <h3 class="text-lg font-bold text-[#1b4380]">Message Received</h3>
              <p class="text-sm text-brand-muted">Thank you for reaching out. Our procurement support team will respond shortly.</p>
              <button
                type="button"
                (click)="resetForm()"
                class="px-4 py-2 rounded-xl bg-brand-green text-white text-xs font-semibold">
                Send Another Message
              </button>
            </div>
          } @else {
            <form [formGroup]="contactForm" (ngSubmit)="submit()" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Full Name</label>
                  <input
                    formControlName="name"
                    type="text"
                    placeholder="Your name"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#1b4380] focus:outline-none focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green" />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Email Address</label>
                  <input
                    formControlName="email"
                    type="email"
                    placeholder="you@company.com"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#1b4380] focus:outline-none focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green" />
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Subject</label>
                <input
                  formControlName="subject"
                  type="text"
                  placeholder="Vendor onboarding or tender inquiry"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#1b4380] focus:outline-none focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green" />
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Message</label>
                <textarea
                  formControlName="message"
                  rows="4"
                  placeholder="Write your question or request..."
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#1b4380] focus:outline-none focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green"></textarea>
              </div>

              <button
                type="submit"
                [disabled]="contactForm.invalid"
                class="px-6 py-3 rounded-xl bg-brand-green hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm disabled:opacity-50 transition-colors">
                Send Inquiry
              </button>
            </form>
          }
        </div>

      </div>
    </section>
  `
})
export class ContactComponent {
  private readonly fb = inject(FormBuilder);
  readonly submitted = signal(false);

  readonly contactForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    subject: ['', [Validators.required, Validators.minLength(3)]],
    message: ['', [Validators.required, Validators.minLength(10)]]
  });

  submit(): void {
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      return;
    }
    this.submitted.set(true);
  }

  resetForm(): void {
    this.contactForm.reset();
    this.submitted.set(false);
  }
}
