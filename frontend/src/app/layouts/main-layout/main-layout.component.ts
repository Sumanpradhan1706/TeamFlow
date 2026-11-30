import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { finalize } from 'rxjs';
import {
  AuthService,
  NotificationService,
  ThemeService,
  ToastService,
} from '../../core/services';
import { AvatarComponent } from '../../shared/components';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FormsModule, AvatarComponent],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
})
export class MainLayoutComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);
  protected readonly themeService = inject(ThemeService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly mobileMenuOpen = signal(false);
  protected readonly isLoggingOut = signal(false);
  protected searchQuery = '';

  protected readonly currentUser = this.authService.currentUser;
  protected readonly unreadNotifications = this.notificationService.unreadCount;

  protected readonly userInitials = computed(() => {
    const user = this.currentUser();
    if (!user) {
      return 'TF';
    }
    const first = user.firstName?.charAt(0) ?? '';
    const last = user.lastName?.charAt(0) ?? '';
    return (first + last).toUpperCase() || 'TF';
  });

  protected readonly userFullName = computed(() => {
    const user = this.currentUser();
    if (!user) {
      return 'Workspace Member';
    }
    return `${user.firstName} ${user.lastName}`.trim();
  });

  ngOnInit(): void {
    this.authService.initializeCsrf().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      error: () => {
        // Ignore silent CSRF warmup errors; mutating services retry on demand.
      },
    });

    this.notificationService
      .getNotifications()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: () => {
          // Non-blocking badge refresh
        },
      });
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected onSearchSubmit(): void {
    const q = this.searchQuery.trim();
    this.closeMobileMenu();
    void this.router.navigate(['/tasks'], {
      queryParams: q ? { search: q } : {},
    });
  }

  protected onLogout(): void {
    if (this.isLoggingOut()) {
      return;
    }
    this.isLoggingOut.set(true);
    this.authService
      .logout()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoggingOut.set(false)),
      )
      .subscribe({
        next: () => {
          this.toastService.info('Signed out', 'You have been securely logged out.');
          void this.router.navigate(['/login']);
        },
        error: () => {
          void this.router.navigate(['/login']);
        },
      });
  }
}
