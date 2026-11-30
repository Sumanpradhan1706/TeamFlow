import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="tf-badge" [class]="'tone-' + tone">
      <span class="tf-badge-dot" aria-hidden="true"></span>
      {{ label }}
    </span>
  `,
  styles: [
    `
      .tf-badge {
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
        padding: 0.2rem 0.6rem;
        border-radius: var(--radius-full);
        font-size: var(--font-size-xs);
        font-weight: var(--font-weight-medium);
        border: 1px solid transparent;
        white-space: nowrap;
      }

      .tf-badge-dot {
        width: 0.375rem;
        height: 0.375rem;
        border-radius: var(--radius-full);
        background: currentColor;
      }

      .tone-success {
        background: var(--color-success-bg);
        color: var(--color-success-text);
        border-color: var(--color-success-border);
      }

      .tone-warning {
        background: var(--color-warning-bg);
        color: var(--color-warning-text);
        border-color: var(--color-warning-border);
      }

      .tone-danger {
        background: var(--color-danger-bg);
        color: var(--color-danger-text);
        border-color: var(--color-danger-border);
      }

      .tone-info {
        background: var(--color-info-bg);
        color: var(--color-info-text);
        border-color: var(--color-info-border);
      }

      .tone-neutral {
        background: var(--color-surface-hover);
        color: var(--color-text-secondary);
        border-color: var(--color-border);
      }
    `,
  ],
})
export class StatusBadgeComponent {
  @Input({ required: true }) value!: string;

  protected get label(): string {
    return this.value.replace(/_/g, ' ');
  }

  protected get tone(): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
    switch (this.value) {
      case 'ACTIVE':
      case 'DONE':
      case 'COMPLETED':
      case 'ONLINE':
        return 'success';
      case 'IN_PROGRESS':
      case 'PLANNING':
      case 'MEDIUM':
      case 'MILESTONE':
        return 'info';
      case 'IN_REVIEW':
      case 'ON_HOLD':
      case 'HIGH':
      case 'BUSY':
      case 'AWAY':
        return 'warning';
      case 'URGENT':
      case 'DEADLINE':
        return 'danger';
      default:
        return 'neutral';
    }
  }
}
