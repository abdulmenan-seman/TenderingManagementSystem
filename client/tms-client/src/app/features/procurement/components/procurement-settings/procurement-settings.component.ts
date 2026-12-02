import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../../core/services/auth';
import { ProcurementService } from '../../../../core/services/procurement.service';

@Component({
  selector: 'app-procurement-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="max-w-3xl space-y-6">
      <header class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <h1 class="text-2xl font-bold text-[#1b4380]">Account Settings</h1>
        <p class="text-xs sm:text-sm text-slate-500">Review your officer profile and update your account password.</p>
      </header>

      <section class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-100">
          <span class="block text-slate-400 uppercase font-semibold">Full Name</span>
          <span class="text-sm font-bold text-slate-800">{{ authService.currentUser()?.fullName }}</span>
        </div>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-100">
          <span class="block text-slate-400 uppercase font-semibold">Email</span>
          <span class="text-sm font-bold text-slate-800">{{ authService.currentUser()?.email }}</span>
        </div>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-100">
          <span class="block text-slate-400 uppercase font-semibold">Role</span>
          <span class="text-sm font-bold text-emerald-700">{{ authService.currentUser()?.role }}</span>
        </div>
      </section>

      @if (successMessage()) {
        <div class="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <mat-icon class="!w-4 !h-4 !text-base text-emerald-600">check_circle</mat-icon>
          <span>{{ successMessage() }}</span>
        </div>
      }

      @if (procurementService.error()) {
        <div class="rounded-xl bg-red-50 border border-red-200 p-4 text-xs font-semibold text-red-700">
          {{ procurementService.error() }}
        </div>
      }

      <form [formGroup]="passwordForm" (ngSubmit)="changePassword()" class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 class="text-base font-bold text-[#1b4380]">Change Password</h2>

        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Current Password</label>
          <input formControlName="currentPassword" type="password" class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">New Password</label>
            <input formControlName="newPassword" type="password" placeholder="Min 8 chars, upper, lower, digit, symbol" class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Confirm New Password</label>
            <input formControlName="confirmPassword" type="password" class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
          </div>
        </div>

        @if (passwordForm.hasError('mismatch') && passwordForm.get('confirmPassword')?.touched) {
          <p class="text-xs text-red-600 font-semibold">Passwords do not match.</p>
        }

        <button
          type="submit"
          [disabled]="passwordForm.invalid || isSaving()"
          class="px-5 py-2.5 rounded-xl bg-[#1b4380] hover:bg-blue-900 text-white text-sm font-semibold disabled:opacity-50">
          {{ isSaving() ? 'Updating...' : 'Update Password' }}
        </button>
      </form>
    </div>
  `
})
export class ProcurementSettingsComponent {
  readonly authService = inject(AuthService);
  readonly procurementService = inject(ProcurementService);
  private readonly fb = inject(FormBuilder);

  readonly isSaving = signal(false);
  readonly successMessage = signal('');

  readonly passwordForm = this.fb.nonNullable.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: [
        '',
        [
          Validators.required,
          Validators.minLength(8),
          Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/)
        ]
      ],
      confirmPassword: ['', [Validators.required]]
    },
    { validators: this.passwordMatch }
  );

  private passwordMatch(group: AbstractControl): ValidationErrors | null {
    return group.get('newPassword')?.value === group.get('confirmPassword')?.value
      ? null
      : { mismatch: true };
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.successMessage.set('');
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();

    this.procurementService.changePassword(currentPassword, newPassword).subscribe({
      next: (res) => {
        this.isSaving.set(false);
        this.successMessage.set(res.message || 'Password updated successfully.');
        this.passwordForm.reset();
      },
      error: () => {
        this.isSaving.set(false);
      }
    });
  }
}
