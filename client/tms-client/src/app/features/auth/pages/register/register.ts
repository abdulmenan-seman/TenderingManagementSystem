import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { catchError, of, switchMap } from 'rxjs';
import { AuthService } from '../../../../core/services/auth';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, MatIconModule],
  templateUrl: './register.html',
  styleUrl: './register.scss'
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly hidePassword = signal(true);
  readonly hideConfirmPassword = signal(true);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  readonly registerForm = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: [
        '',
        [
          Validators.required,
          Validators.minLength(8),
          Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/)
        ]
      ],
      confirmPassword: ['', [Validators.required]],
      companyName: ['', [Validators.required, Validators.minLength(2)]],
      taxIdNumber: ['', [Validators.required]],
      businessLicenseNumber: ['', [Validators.required]],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^[0-9+() -]{9,18}$/)]],
      address: ['', [Validators.required, Validators.minLength(5)]]
    },
    { validators: this.passwordMatchValidator }
  );

  private passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  hasError(controlName: string, errorCode?: string): boolean {
    const control = this.registerForm.get(controlName);
    if (!control || !control.touched) return false;
    return errorCode ? control.hasError(errorCode) : control.invalid;
  }

  togglePasswordVisibility(): void {
    this.hidePassword.update((hidden) => !hidden);
  }

  toggleConfirmPasswordVisibility(): void {
    this.hideConfirmPassword.update((hidden) => !hidden);
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    const v = this.registerForm.getRawValue();
    const email = v.email.trim();
    const fullName = v.fullName.trim();

    this.authService
      .registerAndSetupSupplier(
        { fullName, email, password: v.password },
        {
          companyName: v.companyName.trim(),
          contactPerson: fullName,
          taxIdNumber: v.taxIdNumber.trim(),
          businessLicenseNumber: v.businessLicenseNumber.trim(),
          phoneNumber: v.phoneNumber.trim(),
          address: v.address.trim()
        }
      )
      .pipe(
        switchMap(() =>
          this.authService.login({ email, password: v.password }).pipe(
            catchError(() => {
              this.router.navigate(['/auth/login'], { queryParams: { registered: '1' } });
              return of(null);
            })
          )
        )
      )
      .subscribe({
        next: (tokenResponse) => {
          this.isLoading.set(false);
          if (tokenResponse) {
            this.authService.navigateToDashboard();
          }
        },
        error: (err: HttpErrorResponse) => {
          this.isLoading.set(false);
          this.errorMessage.set(this.extractErrorMessage(err));
        }
      });
  }

  private extractErrorMessage(err: HttpErrorResponse): string {
    if (err.status === 409) {
      return 'A company account with this email address already exists.';
    }
    if (Array.isArray(err.error) && err.error.length > 0) {
      const descriptions = err.error
        .map((item: { description?: string }) => item?.description)
        .filter((desc): desc is string => Boolean(desc));
      if (descriptions.length > 0) {
        return descriptions.join(' ');
      }
    }
    if (err.error?.detail) return err.error.detail;
    if (err.error?.title) return err.error.title;
    if (err.status === 429) return 'Too many requests. Please wait a few seconds and try again.';
    return 'Registration failed. Please check your company details and try again.';
  }
}
