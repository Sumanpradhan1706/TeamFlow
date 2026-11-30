import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ApiError, DashboardSummary } from '../../core/models';
import { AuthService, DashboardService } from '../../core/services';
import {
  AvatarComponent,
  EmptyStateComponent,
  SkeletonLoaderComponent,
  StatusBadgeComponent,
} from '../../shared/components';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    AvatarComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly summary = signal<DashboardSummary | null>(null);
  protected readonly today = new Date();

  protected readonly subtitle = computed(() => {
    const firstName = this.authService.currentUser()?.firstName;
    return firstName
      ? `Workspace summary and active deliverables for ${firstName}.`
      : 'Workspace summary and active deliverables across your team.';
  });

  protected readonly completionRate = computed(() => {
    const data = this.summary();
    if (!data || data.totalTasks === 0) {
      return 0;
    }
    return Math.round((data.completedTasks / data.totalTasks) * 100);
  });

  protected readonly activeProjectRatio = computed(() => {
    const data = this.summary();
    if (!data || data.totalProjects === 0) {
      return 0;
    }
    return Math.round((data.activeProjects / data.totalProjects) * 100);
  });

  protected readonly taskDistribution = computed(() => {
    const data = this.summary();
    const total = data?.totalTasks || 1;
    const map = data?.tasksByStatus || {};
    const statuses = [
      { key: 'TODO', label: 'To Do', color: '#a1a1aa' },
      { key: 'IN_PROGRESS', label: 'In Progress', color: '#52525b' },
      { key: 'IN_REVIEW', label: 'In Review', color: '#f59e0b' },
      { key: 'DONE', label: 'Completed', color: '#10b981' },
    ];
    return statuses.map((item) => {
      const count = map[item.key] ?? 0;
      return {
        ...item,
        count,
        percent: Math.round((count / total) * 100),
      };
    });
  });

  ngOnInit(): void {
    this.loadDashboard();
  }

  protected loadDashboard(): void {
    this.loading.set(true);
    this.error.set(null);

    this.dashboardService
      .getDashboard()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (data) => this.summary.set(data),
        error: (err: ApiError) => {
          this.error.set(err.message || 'Unable to load dashboard metrics.');
        },
      });
  }
}
