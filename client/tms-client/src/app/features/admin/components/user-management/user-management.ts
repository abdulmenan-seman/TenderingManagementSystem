import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { UserManagementService } from '../../../../core/services/user-management';
import { UserListItem, LoginActivityLog, CreateUserDto, UpdateUserDto } from '../../../../core/models/user-management.model';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatTooltipModule
  ],
  templateUrl: './user-management.html'
})
export class UserManagementComponent implements OnInit {
  protected readonly Math = Math;

  private readonly userService = inject(UserManagementService);
  private readonly fb = inject(FormBuilder);

  // Core Data Signals
  readonly users = signal<UserListItem[]>([]);
  readonly totalUsers = signal(0);
  readonly isLoading = signal(false);
  readonly isSubmitting = signal(false);
  readonly activeTab = signal<'users' | 'activity'>('users');
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  // Modal & Selection Signals
  readonly isUserModalOpen = signal(false);
  readonly isPasswordModalOpen = signal(false);
  readonly selectedUser = signal<UserListItem | null>(null);
  readonly activityLogs = signal<LoginActivityLog[]>([]);

  readonly availableRoles: string[] = ['Admin', 'TenderOfficer', 'Evaluator'];
  readonly filterRoles: string[] = ['Admin', 'TenderOfficer', 'Evaluator', 'Bidder'];

  // Filters & Pagination State
  readonly searchTerm = signal('');
  readonly selectedRole = signal('');
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);

  // Reactive Forms
  userForm!: FormGroup;
  passwordForm!: FormGroup;

  ngOnInit(): void {
    this.initForms();
    this.loadUsers();
  }

  private initForms(): void {
    this.userForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      roles: this.fb.array([], [Validators.required]),
      isActive: [true],
      password: ['']
    });

    this.passwordForm = this.fb.group({
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      mustChangePasswordOnLogin: [true]
    });
  }

  get rolesFormArray(): FormArray {
    return this.userForm.get('roles') as FormArray;
  }

  isRoleSelected(role: string): boolean {
    return this.rolesFormArray.controls.some((ctrl) => ctrl.value === role);
  }

  onRoleCheckboxChange(event: Event, role: string): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.rolesFormArray.clear();
    if (checked) {
      this.rolesFormArray.push(new FormControl(role));
    }
    this.rolesFormArray.markAsTouched();
  }

  getDisplayedCountEnd(): number {
    return Math.min(this.currentPage() * this.pageSize(), this.totalUsers());
  }

  loadUsers(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.userService
      .getUsers({
        searchTerm: this.searchTerm(),
        role: this.selectedRole(),
        pageNumber: this.currentPage(),
        pageSize: this.pageSize()
      })
      .subscribe({
        next: (res) => {
          this.users.set(res.items);
          this.totalUsers.set(res.totalCount);
          this.isLoading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.isLoading.set(false);
          this.errorMessage.set(this.extractError(err, 'Failed to load user accounts.'));
        }
      });
  }

  loadActivityLogs(): void {
    this.userService.getLoginActivityLogs().subscribe({
      next: (logs) => this.activityLogs.set(logs),
      error: (err: HttpErrorResponse) =>
        this.errorMessage.set(this.extractError(err, 'Failed to load security audit logs.'))
    });
  }

  openCreateModal(): void {
    this.errorMessage.set('');
    this.selectedUser.set(null);
    this.rolesFormArray.clear();
    this.userForm.reset({ isActive: true });

    this.userForm.get('password')?.setValidators([Validators.required, Validators.minLength(8)]);
    this.userForm.get('password')?.updateValueAndValidity();

    this.isUserModalOpen.set(true);
  }

  openEditModal(user: UserListItem): void {
    this.errorMessage.set('');
    this.selectedUser.set(user);
    this.rolesFormArray.clear();

    this.userForm.get('password')?.clearValidators();
    this.userForm.get('password')?.updateValueAndValidity();

    user.roles.forEach((r) => {
      if (this.availableRoles.includes(r)) {
        this.rolesFormArray.push(new FormControl(r));
      }
    });

    this.userForm.patchValue({
      fullName: user.fullName,
      email: user.email,
      isActive: user.isActive,
      password: ''
    });
    this.isUserModalOpen.set(true);
  }

  openResetPasswordModal(user: UserListItem): void {
    this.errorMessage.set('');
    this.selectedUser.set(user);
    this.passwordForm.reset({ mustChangePasswordOnLogin: true });
    this.isPasswordModalOpen.set(true);
  }

  saveUser(): void {
    if (this.userForm.invalid || this.isSubmitting()) {
      this.userForm.markAllAsTouched();
      return;
    }

    const rawValue = this.userForm.value;
    const selectedUser = this.selectedUser();
    const primaryRole: string =
      Array.isArray(rawValue.roles) && rawValue.roles.length > 0 ? rawValue.roles[0] : 'Evaluator';

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    if (selectedUser) {
      const updatePayload: UpdateUserDto = {
        fullName: rawValue.fullName,
        email: rawValue.email,
        role: primaryRole,
        isActive: rawValue.isActive
      };

      this.userService.updateUser(selectedUser.id, updatePayload).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.isUserModalOpen.set(false);
          this.showSuccess('Staff account updated.');
          this.loadUsers();
        },
        error: (err: HttpErrorResponse) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(this.extractError(err, 'Failed to update staff account.'));
        }
      });
    } else {
      const createPayload: CreateUserDto = {
        fullName: rawValue.fullName,
        email: rawValue.email,
        role: primaryRole,
        password: rawValue.password
      };

      this.userService.createUser(createPayload).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.isUserModalOpen.set(false);
          this.showSuccess('Staff account created.');
          this.loadUsers();
        },
        error: (err: HttpErrorResponse) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(this.extractError(err, 'Failed to create staff account.'));
        }
      });
    }
  }

  confirmResetPassword(): void {
    if (this.passwordForm.invalid || !this.selectedUser() || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    this.errorMessage.set('');
    this.userService.resetPassword(this.selectedUser()!.id, this.passwordForm.value).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.isPasswordModalOpen.set(false);
        this.showSuccess(`Password reset for ${this.selectedUser()?.email}.`);
      },
      error: (err: HttpErrorResponse) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(this.extractError(err, 'Failed to reset password.'));
      }
    });
  }

  toggleUserStatus(user: UserListItem): void {
    this.userService.toggleUserStatus(user.id, !user.isActive).subscribe({
      next: () => {
        this.showSuccess(`${user.fullName} is now ${!user.isActive ? 'Active' : 'Disabled'}.`);
        this.loadUsers();
      },
      error: (err: HttpErrorResponse) =>
        this.errorMessage.set(this.extractError(err, 'Failed to update account status.'))
    });
  }

  deleteUser(user: UserListItem): void {
    if (!confirm(`Delete account ${user.email}? This will revoke access.`)) return;

    this.userService.softDeleteUser(user.id).subscribe({
      next: () => {
        this.showSuccess(`Account ${user.email} removed.`);
        this.loadUsers();
      },
      error: (err: HttpErrorResponse) =>
        this.errorMessage.set(this.extractError(err, 'Failed to delete user account.'))
    });
  }

  onSearch(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.searchTerm.set(val);
    this.currentPage.set(1);
    this.loadUsers();
  }

  onRoleFilter(role: string): void {
    this.selectedRole.set(role);
    this.currentPage.set(1);
    this.loadUsers();
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage.set(page);
      this.loadUsers();
    }
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.totalUsers() / this.pageSize()));
  }

  switchTab(tab: 'users' | 'activity'): void {
    this.activeTab.set(tab);
    if (tab === 'activity') this.loadActivityLogs();
  }

  private showSuccess(message: string): void {
    this.successMessage.set(message);
    setTimeout(() => this.successMessage.set(''), 4000);
  }

  private extractError(err: HttpErrorResponse, fallback: string): string {
    if (Array.isArray(err.error) && err.error.length > 0) {
      const descriptions = err.error
        .map((item: { description?: string }) => item?.description)
        .filter((d): d is string => Boolean(d));
      if (descriptions.length > 0) return descriptions.join(' ');
    }
    return err?.error?.detail || err?.error?.title || fallback;
  }
}
