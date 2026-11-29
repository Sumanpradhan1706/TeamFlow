import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, of, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { API_BASE_URL, API_ENDPOINTS } from '../config';
import {
  ApiError,
  ApiErrorResponse,
  ApiResponse,
  AuthUser,
  LoginRequest,
  RegisterRequest,
} from '../models';

/**
 * Centralized authentication service using Spring Boot HttpOnly cookie JWT
 * and SPA-compatible XSRF-TOKEN CSRF protection.
 */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  private readonly currentUserSignal = signal<AuthUser | null>(null);
  private readonly initializedSignal = signal<boolean>(false);

  private inFlightMeRequest$: Observable<AuthUser | null> | null = null;
  private inFlightCsrfRequest$: Observable<void> | null = null;
  private csrfInitialized = false;

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly authInitialized = this.initializedSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUserSignal() !== null);

  /**
   * Requests a CSRF token cookie (XSRF-TOKEN) from the backend.
   * Deduplicates concurrent in-flight requests and should be called before
   * state-changing authentication requests.
   */
  initializeCsrf(force = false): Observable<void> {
    if (!force && this.csrfInitialized) {
      return of(undefined);
    }

    if (!force && this.inFlightCsrfRequest$) {
      return this.inFlightCsrfRequest$;
    }

    const request$ = this.http
      .get<void>(this.endpoint(API_ENDPOINTS.auth.csrf))
      .pipe(
        tap(() => {
          this.csrfInitialized = true;
        }),
        catchError((error: unknown) => {
          this.csrfInitialized = false;
          return throwError(() => this.toApiError(error));
        }),
        finalize(() => {
          this.inFlightCsrfRequest$ = null;
        }),
        shareReplay(1),
      );

    this.inFlightCsrfRequest$ = request$;
    return request$;
  }

  /**
   * Invalidates cached CSRF initialization state (e.g., after a 403 response or logout)
   * so the next state-changing auth request re-fetches `/api/auth/csrf`.
   */
  invalidateCsrf(): void {
    this.csrfInitialized = false;
  }

  /**
   * Authenticates an existing user. The JWT is set by the server in an HttpOnly cookie.
   */
  login(credentials: LoginRequest): Observable<AuthUser> {
    return this.initializeCsrf().pipe(
      switchMap(() =>
        this.http.post<ApiResponse<AuthUser>>(
          this.endpoint(API_ENDPOINTS.auth.login),
          credentials,
        ),
      ),
      map((response) => response.data),
      tap((user) => {
        this.currentUserSignal.set(user);
        this.initializedSignal.set(true);
      }),
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 403) {
          this.invalidateCsrf();
        }
        return throwError(() => this.toApiError(error));
      }),
    );
  }

  /**
   * Registers a new user. The JWT is set by the server in an HttpOnly cookie.
   */
  register(payload: RegisterRequest): Observable<AuthUser> {
    return this.initializeCsrf().pipe(
      switchMap(() =>
        this.http.post<ApiResponse<AuthUser>>(
          this.endpoint(API_ENDPOINTS.auth.register),
          payload,
        ),
      ),
      map((response) => response.data),
      tap((user) => {
        this.currentUserSignal.set(user);
        this.initializedSignal.set(true);
      }),
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 403) {
          this.invalidateCsrf();
        }
        return throwError(() => this.toApiError(error));
      }),
    );
  }

  /**
   * Retrieves the currently authenticated user from `/api/auth/me`.
   * Caches the session state and deduplicates concurrent in-flight requests
   * to avoid unnecessary repeated `/me` calls.
   */
  getCurrentUser(forceRefresh = false): Observable<AuthUser | null> {
    if (!forceRefresh && this.initializedSignal()) {
      return of(this.currentUserSignal());
    }

    if (!forceRefresh && this.inFlightMeRequest$) {
      return this.inFlightMeRequest$;
    }

    const request$ = this.http
      .get<ApiResponse<AuthUser>>(this.endpoint(API_ENDPOINTS.auth.me))
      .pipe(
        map((response) => response.data),
        tap((user) => {
          this.currentUserSignal.set(user);
          this.initializedSignal.set(true);
        }),
        catchError((error: unknown) => {
          if (error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403)) {
            this.currentUserSignal.set(null);
            this.initializedSignal.set(true);
            return of(null);
          }
          return throwError(() => this.toApiError(error));
        }),
        finalize(() => {
          this.inFlightMeRequest$ = null;
        }),
        shareReplay(1),
      );

    this.inFlightMeRequest$ = request$;
    return request$;
  }

  /**
   * Logs out the current user by clearing the server-side HttpOnly JWT cookie
   * and resetting client authentication state.
   */
  logout(): Observable<void> {
    return this.initializeCsrf().pipe(
      switchMap(() =>
        this.http.post<ApiResponse<void>>(this.endpoint(API_ENDPOINTS.auth.logout), {}),
      ),
      map(() => undefined),
      tap(() => {
        this.currentUserSignal.set(null);
        this.initializedSignal.set(true);
        this.invalidateCsrf();
      }),
      catchError((error: unknown) => {
        this.currentUserSignal.set(null);
        this.initializedSignal.set(true);
        this.invalidateCsrf();
        return throwError(() => this.toApiError(error));
      }),
    );
  }

  /**
   * Clears cached authentication state (e.g., after an unexpected 401 response).
   */
  clearSessionState(): void {
    this.currentUserSignal.set(null);
    this.initializedSignal.set(true);
    this.invalidateCsrf();
  }

  private endpoint(path: string): string {
    const base = this.apiBaseUrl.endsWith('/')
      ? this.apiBaseUrl.slice(0, -1)
      : this.apiBaseUrl;
    return `${base}${path}`;
  }

  private toApiError(error: unknown): ApiError {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as Partial<ApiErrorResponse> | null;
      return {
        status: body?.status ?? error.status,
        error: body?.error ?? (error.statusText || 'Request Failed'),
        message: body?.message ?? (error.message || 'An unexpected error occurred'),
        validationErrors: body?.validationErrors,
      };
    }

    return {
      status: 0,
      error: 'Unknown Error',
      message: 'An unexpected error occurred',
    };
  }
}
