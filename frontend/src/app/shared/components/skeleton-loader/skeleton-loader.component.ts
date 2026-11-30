import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-skeleton-loader',
  standalone: true,
  template: `
    @switch (variant) {
      @case ('cards') {
        <div class="skeleton-grid">
          @for (item of items; track item) {
            <div class="skeleton-card">
              <div class="skeleton-line w-40 h-4"></div>
              <div class="skeleton-line w-85 h-3"></div>
              <div class="skeleton-line w-65 h-3"></div>
              <div class="skeleton-footer">
                <div class="skeleton-line w-30 h-3"></div>
                <div class="skeleton-pill"></div>
              </div>
            </div>
          }
        </div>
      }
      @case ('rows') {
        <div class="skeleton-rows">
          @for (item of items; track item) {
            <div class="skeleton-row">
              <div class="skeleton-circle"></div>
              <div class="skeleton-row-lines">
                <div class="skeleton-line w-45 h-3"></div>
                <div class="skeleton-line w-70 h-2"></div>
              </div>
              <div class="skeleton-pill"></div>
            </div>
          }
        </div>
      }
      @case ('board') {
        <div class="skeleton-board">
          @for (col of [1, 2, 3, 4]; track col) {
            <div class="skeleton-col">
              <div class="skeleton-line w-45 h-4"></div>
              <div class="skeleton-card"></div>
              <div class="skeleton-card"></div>
            </div>
          }
        </div>
      }
    }
  `,
  styles: [
    `
      .skeleton-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: 1rem;
      }

      .skeleton-board {
        display: grid;
        grid-template-columns: repeat(4, minmax(220px, 1fr));
        gap: 1rem;
        overflow-x: auto;
      }

      .skeleton-col {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        padding: 1rem;
        border-radius: var(--radius-xl);
        border: 1px solid var(--color-border);
        background: var(--color-surface);
      }

      .skeleton-card {
        padding: 1.25rem;
        border-radius: var(--radius-xl);
        border: 1px solid var(--color-border);
        background: var(--color-surface);
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }

      .skeleton-rows {
        display: flex;
        flex-direction: column;
        gap: 0.625rem;
      }

      .skeleton-row {
        display: flex;
        align-items: center;
        gap: 0.875rem;
        padding: 0.875rem 1rem;
        border-radius: var(--radius-xl);
        border: 1px solid var(--color-border);
        background: var(--color-surface);
      }

      .skeleton-row-lines {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }

      .skeleton-line,
      .skeleton-circle,
      .skeleton-pill {
        background: linear-gradient(
          90deg,
          var(--color-surface-hover) 25%,
          var(--color-surface-active) 50%,
          var(--color-surface-hover) 75%
        );
        background-size: 200% 100%;
        animation: shimmer 1.4s infinite linear;
        border-radius: var(--radius-md);
      }

      .skeleton-circle {
        width: 2.25rem;
        height: 2.25rem;
        border-radius: var(--radius-full);
        flex-shrink: 0;
      }

      .skeleton-pill {
        width: 4.5rem;
        height: 1.35rem;
        border-radius: var(--radius-full);
      }

      .skeleton-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 0.5rem;
      }

      .h-2 { height: 0.5rem; }
      .h-3 { height: 0.75rem; }
      .h-4 { height: 1rem; }
      .w-30 { width: 30%; }
      .w-40 { width: 40%; }
      .w-45 { width: 45%; }
      .w-65 { width: 65%; }
      .w-70 { width: 70%; }
      .w-85 { width: 85%; }

      @keyframes shimmer {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
      }
    `,
  ],
})
export class SkeletonLoaderComponent {
  @Input() variant: 'cards' | 'rows' | 'board' = 'cards';
  @Input() count = 4;

  protected get items(): number[] {
    return Array.from({ length: this.count }, (_, idx) => idx);
  }
}
