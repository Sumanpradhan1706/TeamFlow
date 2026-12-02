import { DOCUMENT } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ThemeService } from '../../core/services';
import {
  NOTIFICATION_PREFS_STORAGE_KEY,
  SettingsComponent,
} from './settings.component';

describe('SettingsComponent', () => {
  beforeEach(() => {
    localStorage.removeItem(NOTIFICATION_PREFS_STORAGE_KEY);
    localStorage.removeItem('teamflow-theme');
  });

  afterEach(() => {
    localStorage.removeItem(NOTIFICATION_PREFS_STORAGE_KEY);
    localStorage.removeItem('teamflow-theme');
  });

  async function createComponent() {
    TestBed.configureTestingModule({
      imports: [SettingsComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  it('uses sensible defaults for a first-time user', async () => {
    const fixture = await createComponent();
    const checkboxes = fixture.nativeElement.querySelectorAll(
      'input[type="checkbox"]',
    ) as NodeListOf<HTMLInputElement>;

    expect(checkboxes.length).toBe(3);
    expect(checkboxes[0].checked).toBe(true);
    expect(checkboxes[1].checked).toBe(true);
    expect(checkboxes[2].checked).toBe(true);
  });

  it('persists changes immediately and restores them after component recreation', async () => {
    const firstFixture = await createComponent();
    const checkboxes = firstFixture.nativeElement.querySelectorAll(
      'input[type="checkbox"]',
    ) as NodeListOf<HTMLInputElement>;

    // Uncheck Email Digests and Deadline Reminders
    checkboxes[0].click();
    checkboxes[2].click();
    firstFixture.detectChanges();
    await firstFixture.whenStable();

    const stored = JSON.parse(localStorage.getItem(NOTIFICATION_PREFS_STORAGE_KEY) ?? '{}');
    expect(stored).toEqual({
      emailNotifications: false,
      taskNotifications: true,
      deadlineReminders: false,
    });

    // Recreate component in a fresh TestBed
    TestBed.resetTestingModule();
    const secondFixture = await createComponent();
    const restoredCheckboxes = secondFixture.nativeElement.querySelectorAll(
      'input[type="checkbox"]',
    ) as NodeListOf<HTMLInputElement>;

    expect(restoredCheckboxes[0].checked).toBe(false);
    expect(restoredCheckboxes[1].checked).toBe(true);
    expect(restoredCheckboxes[2].checked).toBe(false);
  });

  it('falls back safely when stored JSON is malformed or invalid', async () => {
    localStorage.setItem(NOTIFICATION_PREFS_STORAGE_KEY, '{not-valid-json');

    const fixture = await createComponent();
    const checkboxes = fixture.nativeElement.querySelectorAll(
      'input[type="checkbox"]',
    ) as NodeListOf<HTMLInputElement>;

    expect(checkboxes[0].checked).toBe(true);
    expect(checkboxes[1].checked).toBe(true);
    expect(checkboxes[2].checked).toBe(true);
  });

  it('keeps existing theme functionality unaffected', async () => {
    const fixture = await createComponent();
    const themeService = TestBed.inject(ThemeService);
    const doc = TestBed.inject(DOCUMENT);

    const themeButtons = fixture.nativeElement.querySelectorAll(
      '.theme-choice',
    ) as NodeListOf<HTMLButtonElement>;

    themeButtons[1].click();
    fixture.detectChanges();

    expect(themeService.isDark()).toBe(true);
    expect(doc.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('teamflow-theme')).toBe('dark');
  });
});
