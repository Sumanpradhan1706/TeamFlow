import { Injectable, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
}

interface ActiveConfirmDialog extends ConfirmDialogOptions {
  result$: Subject<boolean>;
}

@Injectable({
  providedIn: 'root',
})
export class ConfirmDialogService {
  private readonly activeDialogSignal = signal<ActiveConfirmDialog | null>(null);

  readonly activeDialog = this.activeDialogSignal.asReadonly();

  confirm(options: ConfirmDialogOptions): Observable<boolean> {
    const current = this.activeDialogSignal();
    if (current) {
      current.result$.next(false);
      current.result$.complete();
    }

    const result$ = new Subject<boolean>();
    this.activeDialogSignal.set({
      confirmLabel: 'Confirm',
      cancelLabel: 'Cancel',
      tone: 'danger',
      ...options,
      result$,
    });
    return result$.asObservable();
  }

  resolve(confirmed: boolean): void {
    const current = this.activeDialogSignal();
    if (!current) {
      return;
    }
    this.activeDialogSignal.set(null);
    current.result$.next(confirmed);
    current.result$.complete();
  }
}
