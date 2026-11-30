import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ApiError, NotificationItem, NotificationType } from '../../core/models';
import { NotificationService, ToastService } from '../../core/services';
import {
  EmptyStateComponent,
  SkeletonLoaderComponent,
  StatusBadgeComponent,
} from '../../shared/components';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [DatePipe, EmptyStateComponent, SkeletonLoaderComponent, StatusBadgeComponent],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.scss',
})
export class NotificationsComponent implements OnInit {
  private readonly notificationService = inject(NotificationService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly filter = signal<'ALL' | 'UNREAD' | NotificationType>('ALL');
  protected readonly markingAll = signal(false);

  protected readonly notifications = this.notificationService.notifications;
  protected readonly unreadCount = this.notificationService.unreadCount;

  protected readonly filteredNotifications = computed(() => {
    const activeFilter = this.filter();
    return this.notifications().filter((item) => {
      if (activeFilter === 'ALL') return true;
      if (activeFilter === 'UNREAD') return !item.read;
      return item.type === activeFilter;
    });
  });

  ngOnInit(): void {
    this.loadNotifications();
  }

  protected loadNotifications(): void {
    this.loading.set(true);
    this.error.set(null);

    this.notificationService
      .getNotifications()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        error: (err: ApiError) =>
          this.error.set(err.message || 'Unable to load notifications.'),
      });
  }

  protected markAsRead(item: NotificationItem): void {
    if (item.read) return;

    this.notificationService
      .markAsRead(item.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: (err: ApiError) => this.toastService.error('Action failed', err.message),
      });
  }

  protected markAllAsRead(): void {
    if (this.markingAll() || this.unreadCount() === 0) return;

    this.markingAll.set(true);
    this.notificationService
      .markAllAsRead()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.markingAll.set(false)),
      )
      .subscribe({
        next: () => this.toastService.success('All caught up', 'All notifications marked as read.'),
        error: (err: ApiError) => this.toastService.error('Action failed', err.message),
      });
  }
}
