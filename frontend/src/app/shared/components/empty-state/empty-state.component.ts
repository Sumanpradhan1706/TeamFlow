import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="empty-state">
      <div class="empty-icon" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M8 10h8M8 14h5" />
        </svg>
      </div>
      <h3 class="empty-title">{{ title }}</h3>
      <p class="empty-description">{{ description }}</p>
      @if (actionLabel) {
        <button type="button" class="empty-action" (click)="action.emit()">
          {{ actionLabel }}
        </button>
      }
    </div>
  `,
  styles: [
    `
      .empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 2.5rem 1.5rem;
        border: 1px dashed var(--color-border);
        border-radius: var(--radius-lg);
        background: var(--color-surface);
      }

      .empty-icon {
        width: 2.5rem;
        height: 2.5rem;
        border-radius: var(--radius-md);
        background: var(--color-primary-light);
        color: var(--color-text-secondary);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 0.875rem;
      }

      .empty-title {
        margin: 0;
        font-size: var(--font-size-base);
        font-weight: var(--font-weight-semibold);
        color: var(--color-text);
      }

      .empty-description {
        margin: 0.375rem 0 0;
        max-width: 26rem;
        font-size: var(--font-size-sm);
        color: var(--color-text-muted);
        line-height: 1.5;
      }

      .empty-action {
        margin-top: 1.25rem;
        padding: 0.55rem 1rem;
        border-radius: var(--radius-lg);
        border: none;
        background: var(--color-primary);
        color: var(--color-primary-contrast);
        font-size: var(--font-size-sm);
        font-weight: var(--font-weight-medium);
        transition: background-color var(--transition-fast);

        &:hover {
          background: var(--color-primary-hover);
        }
      }
    `,
  ],
})
export class EmptyStateComponent {
  @Input({ required: true }) title!: string;
  @Input() description = '';
  @Input() actionLabel = '';
  @Output() readonly action = new EventEmitter<void>();
}
