import { Component, HostListener, inject } from '@angular/core';
import { ConfirmDialogService } from '../../../core/services';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (dialogService.activeDialog(); as dialog) {
      <div
        class="dialog-backdrop"
        (click)="dialogService.resolve(false)"
        role="presentation"
      >
        <div
          class="dialog-panel"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-message"
          (click)="$event.stopPropagation()"
        >
          <h3 id="confirm-dialog-title" class="dialog-title">{{ dialog.title }}</h3>
          <p id="confirm-dialog-message" class="dialog-message">{{ dialog.message }}</p>

          <div class="dialog-actions">
            <button
              type="button"
              class="btn-secondary"
              (click)="dialogService.resolve(false)"
            >
              {{ dialog.cancelLabel || 'Cancel' }}
            </button>
            <button
              type="button"
              [class]="dialog.tone === 'primary' ? 'btn-primary' : 'btn-danger'"
              (click)="dialogService.resolve(true)"
            >
              {{ dialog.confirmLabel || 'Confirm' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .dialog-backdrop {
        position: fixed;
        inset: 0;
        z-index: 1300;
        background: rgba(15, 23, 42, 0.55);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1rem;
      }

      .dialog-panel {
        width: 100%;
        max-width: 26rem;
        background: var(--color-surface);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-2xl);
        padding: 1.5rem;
        box-shadow: var(--shadow-xl);
      }

      .dialog-title {
        margin: 0;
        font-size: var(--font-size-lg);
        font-weight: var(--font-weight-semibold);
        color: var(--color-text);
      }

      .dialog-message {
        margin: 0.625rem 0 0;
        font-size: var(--font-size-sm);
        color: var(--color-text-secondary);
        line-height: 1.5;
      }

      .dialog-actions {
        margin-top: 1.5rem;
        display: flex;
        justify-content: flex-end;
        gap: 0.625rem;
      }

      .btn-secondary,
      .btn-danger,
      .btn-primary {
        padding: 0.55rem 1rem;
        border-radius: var(--radius-lg);
        font-size: var(--font-size-sm);
        font-weight: var(--font-weight-medium);
        border: 1px solid transparent;
        transition: background-color var(--transition-fast), border-color var(--transition-fast);
      }

      .btn-secondary {
        background: var(--color-surface);
        border-color: var(--color-border);
        color: var(--color-text);

        &:hover {
          background: var(--color-surface-hover);
        }
      }

      .btn-danger {
        background: var(--color-danger);
        color: #ffffff;

        &:hover {
          opacity: 0.92;
        }
      }

      .btn-primary {
        background: var(--color-primary);
        color: var(--color-primary-contrast);

        &:hover {
          background: var(--color-primary-hover);
        }
      }
    `,
  ],
})
export class ConfirmDialogComponent {
  protected readonly dialogService = inject(ConfirmDialogService);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.dialogService.activeDialog()) {
      this.dialogService.resolve(false);
    }
  }
}
