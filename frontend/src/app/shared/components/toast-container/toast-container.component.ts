import { Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="toast-region" aria-live="polite" aria-atomic="true">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast-card" [class]="'toast-' + toast.type" role="status">
          <div class="toast-indicator" aria-hidden="true"></div>
          <div class="toast-body">
            <p class="toast-title">{{ toast.title }}</p>
            @if (toast.message) {
              <p class="toast-message">{{ toast.message }}</p>
            }
          </div>
          <button
            type="button"
            class="toast-close"
            (click)="toastService.dismiss(toast.id)"
            aria-label="Dismiss notification"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-region {
        position: fixed;
        bottom: 1.25rem;
        right: 1.25rem;
        z-index: 1200;
        display: flex;
        flex-direction: column;
        gap: 0.625rem;
        max-width: 24rem;
        width: calc(100vw - 2.5rem);
        pointer-events: none;
      }

      .toast-card {
        pointer-events: auto;
        display: flex;
        align-items: flex-start;
        gap: 0.75rem;
        padding: 0.875rem 1rem;
        border-radius: var(--radius-xl);
        background: var(--color-surface-elevated);
        border: 1px solid var(--color-border);
        box-shadow: var(--shadow-lg);
        animation: toastIn 180ms ease-out;
      }

      @keyframes toastIn {
        from {
          opacity: 0;
          transform: translateY(8px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .toast-indicator {
        width: 4px;
        align-self: stretch;
        border-radius: var(--radius-full);
        flex-shrink: 0;
      }

      .toast-success .toast-indicator {
        background: var(--color-success);
      }

      .toast-error .toast-indicator {
        background: var(--color-danger);
      }

      .toast-warning .toast-indicator {
        background: var(--color-warning);
      }

      .toast-info .toast-indicator {
        background: var(--color-info);
      }

      .toast-body {
        flex: 1;
        min-width: 0;
      }

      .toast-title {
        margin: 0;
        font-size: var(--font-size-sm);
        font-weight: var(--font-weight-semibold);
        color: var(--color-text);
      }

      .toast-message {
        margin: 0.25rem 0 0;
        font-size: var(--font-size-xs);
        color: var(--color-text-secondary);
        line-height: 1.4;
      }

      .toast-close {
        border: none;
        background: transparent;
        color: var(--color-text-muted);
        padding: 0.25rem;
        border-radius: var(--radius-md);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: background-color var(--transition-fast), color var(--transition-fast);

        &:hover {
          background: var(--color-surface-hover);
          color: var(--color-text);
        }
      }
    `,
  ],
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);
}
