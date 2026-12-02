import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, switchMap, tap, throwError } from 'rxjs';
import { API_BASE_URL, API_ENDPOINTS } from '../config';
import { ApiResponse, NotificationItem } from '../models';
import { buildApiUrl, normalizeApiError } from './api-http.util';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly authService = inject(AuthService);

  private readonly notificationsSignal = signal<NotificationItem[]>([]);

  readonly notifications = this.notificationsSignal.asReadonly();
  readonly unreadCount = computed(
    () => this.notificationsSignal().filter((item) => !item.read).length,
  );

  getNotifications(): Observable<NotificationItem[]> {
    return this.http
      .get<ApiResponse<NotificationItem[]>>(
        buildApiUrl(this.apiBaseUrl, API_ENDPOINTS.notifications),
      )
      .pipe(
        map((res) => res.data),
        tap((items) => this.notificationsSignal.set(items)),
        catchError((err: unknown) => throwError(() => normalizeApiError(err))),
      );
  }

  markAsRead(id: number): Observable<NotificationItem> {
    return this.authService.initializeCsrf().pipe(
      switchMap(() =>
        this.http.put<ApiResponse<NotificationItem>>(
          buildApiUrl(this.apiBaseUrl, `${API_ENDPOINTS.notifications}/${id}/read`),
          {},
        ),
      ),
      map((res) => res.data),
      tap((updated) => {
        this.notificationsSignal.update((list) =>
          list.map((item) => (item.id === updated.id ? updated : item)),
        );
      }),
      catchError((err: unknown) => throwError(() => normalizeApiError(err))),
    );
  }

  markAllAsRead(): Observable<NotificationItem[]> {
    return this.authService.initializeCsrf().pipe(
      switchMap(() =>
        this.http.put<ApiResponse<NotificationItem[]>>(
          buildApiUrl(this.apiBaseUrl, `${API_ENDPOINTS.notifications}/read-all`),
          {},
        ),
      ),
      map((res) => res.data),
      tap((updated) => this.notificationsSignal.set(updated)),
      catchError((err: unknown) => throwError(() => normalizeApiError(err))),
    );
  }
}
