import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService, ThemeService, ToastService } from '../../core/services';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  protected readonly themeService = inject(ThemeService);
  protected readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  protected readonly emailNotifications = signal(true);
  protected readonly taskNotifications = signal(true);
  protected readonly deadlineReminders = signal(true);

  protected savePreferences(): void {
    this.toastService.success('Preferences updated', 'Notification preferences saved for this session.');
  }
}
