import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DashboardSummary } from '../../core/models';
import { AuthService, DashboardService, ToastService } from '../../core/services';
import { AvatarComponent, StatusBadgeComponent } from '../../shared/components';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule, AvatarComponent, StatusBadgeComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly dashboardService = inject(DashboardService);
  private readonly toastService = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly currentUser = this.authService.currentUser;
  protected readonly summary = signal<DashboardSummary | null>(null);

  protected readonly initials = computed(() => {
    const user = this.currentUser();
    if (!user) return 'TF';
    return `${user.firstName?.charAt(0) ?? ''}${user.lastName?.charAt(0) ?? ''}`.toUpperCase() || 'TF';
  });

  protected readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(50)]],
    lastName: ['', [Validators.required, Validators.maxLength(50)]],
    email: [{ value: '', disabled: true }],
    jobTitle: ['Workspace Member'],
    timezone: ['Asia/Kolkata (IST)'],
  });

  ngOnInit(): void {
    const user = this.currentUser();
    if (user) {
      this.form.patchValue({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
      });
    }

    this.dashboardService
      .getDashboard()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => this.summary.set(data),
        error: () => {
          // Non-blocking stats
        },
      });
  }

  protected saveLocalProfile(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.toastService.info(
      'Demo mode notice',
      'Profile changes are previewed locally in this mock release and are not persisted to a database.',
    );
  }
}
