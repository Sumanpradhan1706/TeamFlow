import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'teamflow-theme';

/**
 * Centralized theme service managing light/dark mode via `[data-theme]`
 * on the document root element, persisted in localStorage.
 */
@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly themeSignal = signal<ThemeMode>(this.resolveInitialTheme());

  readonly theme = this.themeSignal.asReadonly();
  readonly isDark = computed(() => this.themeSignal() === 'dark');

  constructor() {
    effect(() => {
      const activeTheme = this.themeSignal();
      this.applyTheme(activeTheme);
    });
  }

  setTheme(mode: ThemeMode): void {
    this.themeSignal.set(mode);
    this.persistTheme(mode);
  }

  toggleTheme(): void {
    this.setTheme(this.themeSignal() === 'dark' ? 'light' : 'dark');
  }

  private resolveInitialTheme(): ThemeMode {
    const stored = this.readStoredTheme();
    if (stored) {
      return stored;
    }

    const win = this.document.defaultView;
    if (win && typeof win.matchMedia === 'function') {
      return win.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    return 'light';
  }

  private readStoredTheme(): ThemeMode | null {
    try {
      const win = this.document.defaultView;
      const value = win?.localStorage?.getItem(THEME_STORAGE_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }

  private persistTheme(mode: ThemeMode): void {
    try {
      const win = this.document.defaultView;
      win?.localStorage?.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Ignore storage access errors in restricted browser contexts
    }
  }

  private applyTheme(mode: ThemeMode): void {
    const root = this.document.documentElement;
    if (root) {
      root.setAttribute('data-theme', mode);
      root.style.colorScheme = mode;
    }
  }
}
