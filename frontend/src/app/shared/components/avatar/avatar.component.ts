import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-avatar',
  standalone: true,
  template: `
    <span
      class="tf-avatar"
      [class]="'size-' + size"
      [style.backgroundColor]="color"
      [title]="name || initials"
    >
      {{ initials }}
      @if (presence) {
        <span class="presence-dot" [class]="'presence-' + presence.toLowerCase()" aria-hidden="true"></span>
      }
    </span>
  `,
  styles: [
    `
      .tf-avatar {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: var(--radius-full);
        color: #ffffff;
        font-weight: var(--font-weight-semibold);
        flex-shrink: 0;
        user-select: none;
        letter-spacing: 0.02em;
      }

      .size-xs { width: 1.5rem; height: 1.5rem; font-size: 0.65rem; }
      .size-sm { width: 2rem; height: 2rem; font-size: 0.75rem; }
      .size-md { width: 2.5rem; height: 2.5rem; font-size: 0.875rem; }
      .size-lg { width: 3.5rem; height: 3.5rem; font-size: 1.125rem; }

      .presence-dot {
        position: absolute;
        bottom: -1px;
        right: -1px;
        width: 0.6rem;
        height: 0.6rem;
        border-radius: var(--radius-full);
        border: 2px solid var(--color-surface);
        background: var(--color-text-muted);
      }

      .presence-online { background: #10b981; }
      .presence-busy { background: #ef4444; }
      .presence-away { background: #f59e0b; }
    `,
  ],
})
export class AvatarComponent {
  @Input({ required: true }) initials!: string;
  @Input() color = '#10b981';
  @Input() name = '';
  @Input() size: 'xs' | 'sm' | 'md' | 'lg' = 'sm';
  @Input() presence = '';
}
