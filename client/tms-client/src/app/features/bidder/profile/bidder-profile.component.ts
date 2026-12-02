import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { BidService } from '../../../core/services/bid.service';

@Component({
  selector: 'app-bidder-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <section class="max-w-3xl space-y-6">
      <header class="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <h1 class="text-xl font-bold text-[#1b4380]">Company Profile</h1>
        <p class="text-xs text-slate-500 mt-0.5">Keep your vendor registration details and primary contact information up to date</p>
      </header>

      @if (savedNotice()) {
        <div class="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <mat-icon class="!w-4 !h-4 !text-base text-emerald-600">check_circle</mat-icon>
          <span>{{ savedNotice() }}</span>
        </div>
      }

      @if (bidService.error()) {
        <div class="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs font-medium text-red-700">
          {{ bidService.error() }}
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="save()" class="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-5">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Full Name</label>
            <input formControlName="fullName" type="text" class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Email Address</label>
            <input [value]="bidService.profile()?.email || ''" disabled class="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Company Name</label>
            <input formControlName="companyName" type="text" class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Contact Person</label>
            <input formControlName="contactPerson" type="text" class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Tax ID (TIN)</label>
            <input formControlName="taxId" type="text" class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Business License No.</label>
            <input formControlName="businessLicenseNo" type="text" class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Phone Number</label>
            <input formControlName="phoneNumber" type="tel" class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Business Address</label>
            <input formControlName="address" type="text" class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800" />
          </div>
        </div>

        <div class="pt-3 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            [disabled]="form.invalid || bidService.savingProfile()"
            class="px-6 py-2.5 rounded-xl bg-[#1b4380] hover:bg-blue-900 text-white text-sm font-semibold disabled:opacity-50 transition-colors">
            {{ bidService.savingProfile() ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>
      </form>
    </section>
  `
})
export class BidderProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly bidService = inject(BidService);
  readonly savedNotice = signal('');

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    phoneNumber: [''],
    companyName: ['', [Validators.required, Validators.minLength(2)]],
    contactPerson: ['', [Validators.required, Validators.minLength(2)]],
    taxId: ['', [Validators.required]],
    businessLicenseNo: ['', [Validators.required]],
    address: ['', [Validators.required, Validators.minLength(5)]]
  });

  ngOnInit(): void {
    this.bidService.loadProfile().subscribe({
      next: (profile) => {
        this.form.patchValue({
          fullName: profile.fullName,
          phoneNumber: profile.phoneNumber ?? '',
          companyName: profile.companyName,
          contactPerson: profile.contactPerson,
          taxId: profile.taxId,
          businessLicenseNo: profile.businessLicenseNo,
          address: profile.address
        });
      }
    });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.savedNotice.set('');
    this.bidService.updateProfile(this.form.getRawValue()).subscribe({
      next: () => this.savedNotice.set('Company profile updated successfully.')
    });
  }
}
