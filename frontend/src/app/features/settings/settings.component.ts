import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService, ThemeService, ToastService } from '../../core/services';

export interface NotificationPreferences {
  emailNotifications: boolean;
  taskNotifications: boolean;
  deadlineReminders: boolean;
}

export const NOTIFICATION_PREFS_STORAGE_KEY = 'teamflow-notification-preferences.v1';

const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  emailNotifications: true,
  taskNotifications: true,
  deadlineReminders: true,
};

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  private readonly document = inject(DOCUMENT);
  protected readonly themeService = inject(ThemeService);
  protected readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  private readonly initialPreferences = this.loadPreferences();

  protected readonly emailNotifications = signal(this.initialPreferences.emailNotifications);
  protected readonly taskNotifications = signal(this.initialPreferences.taskNotifications);
  protected readonly deadlineReminders = signal(this.initialPreferences.deadlineReminders);

  protected savePreferences(): void {
    const next: NotificationPreferences = {
      emailNotifications: this.emailNotifications(),
      taskNotifications: this.taskNotifications(),
      deadlineReminders: this.deadlineReminders(),
    };
    this.persistPreferences(next);
    this.toastService.success(
      'Preferences updated',
      'Notification preferences saved.',
    );
  }

  private loadPreferences(): NotificationPreferences {
    try {
      const win = this.document.defaultView;
      const raw = win?.localStorage?.getItem(NOTIFICATION_PREFS_STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_NOTIFICATION_PREFERENCES };
      }

      const parsed = JSON.parse(raw) as Partial<Record<keyof NotificationPreferences, unknown>> | null;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ...DEFAULT_NOTIFICATION_PREFERENCES };
      }

      return {
        emailNotifications:
          typeof parsed.emailNotifications === 'boolean'
            ? parsed.emailNotifications
            : DEFAULT_NOTIFICATION_PREFERENCES.emailNotifications,
        taskNotifications:
          typeof parsed.taskNotifications === 'boolean'
            ? parsed.taskNotifications
            : DEFAULT_NOTIFICATION_PREFERENCES.taskNotifications,
        deadlineReminders:
          typeof parsed.deadlineReminders === 'boolean'
            ? parsed.deadlineReminders
            : DEFAULT_NOTIFICATION_PREFERENCES.deadlineReminders,
      };
    } catch {
      return { ...DEFAULT_NOTIFICATION_PREFERENCES };
    }
  }

  private persistPreferences(preferences: NotificationPreferences): void {
    try {
      const win = this.document.defaultView;
      win?.localStorage?.setItem(NOTIFICATION_PREFS_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage access errors in restricted browser contexts
    }
  }
}
