import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_BASE_URL, API_ENDPOINTS } from '../config';
import { AuthService } from '../services';
import { isTeamFlowApiRequest } from './api-credentials.interceptor';

const EXCLUDED_AUTH_PATHS: ReadonlySet<string> = new Set([
  API_ENDPOINTS.auth.login,
  API_ENDPOINTS.auth.register,
  API_ENDPOINTS.auth.me,
  API_ENDPOINTS.auth.csrf,
  API_ENDPOINTS.auth.logout,
]);

const redirectingRouters = new WeakSet<Router>();

/**
 * Extracts the relative API path (without base URL or query string) for endpoint matching.
 */
function extractApiPath(requestUrl: string, apiBaseUrl: string): string {
  const normalizedBase = apiBaseUrl.endsWith('/')
    ? apiBaseUrl.slice(0, -1)
    : apiBaseUrl;

  const withoutQuery = requestUrl.split('?')[0] ?? requestUrl;
  if (normalizedBase && withoutQuery.startsWith(normalizedBase)) {
    return withoutQuery.slice(normalizedBase.length) || '/';
  }
  return withoutQuery;
}

function isExcludedAuthEndpoint(requestUrl: string, apiBaseUrl: string): boolean {
  const apiPath = extractApiPath(requestUrl, apiBaseUrl);
  return EXCLUDED_AUTH_PATHS.has(apiPath);
}

/**
 * Functional HTTP interceptor handling authentication (401) and CSRF (403) errors
 * for TeamFlow business API endpoints.
 *
 * - 401 on protected business endpoints: clears cached session state and redirects
 *   to `/login` with `returnUrl` (preventing repeated redirects).
 * - 401 on auth endpoints (`/auth/login`, `/auth/register`, `/auth/me`, `/auth/csrf`,
 *   `/auth/logout`): rethrows without redirecting.
 * - 403 on any TeamFlow API endpoint: invalidates cached CSRF initialization state
 *   so the next request can re-fetch CSRF, without clearing session state or redirecting.
 */
export const authErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const apiBaseUrl = inject(API_BASE_URL);
  const injector = inject(Injector);

  if (!isTeamFlowApiRequest(req.url, apiBaseUrl)) {
    return next(req);
  }

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      if (error.status === 403) {
        injector.get(AuthService).invalidateCsrf();
        return throwError(() => error);
      }

      if (error.status === 401 && !isExcludedAuthEndpoint(req.url, apiBaseUrl)) {
        const authService = injector.get(AuthService);
        const router = injector.get(Router);

        authService.clearSessionState();

        const currentUrl = router.url || '';
        const alreadyOnLogin =
          currentUrl === '/login' || currentUrl.startsWith('/login?');

        if (!alreadyOnLogin && !redirectingRouters.has(router)) {
          redirectingRouters.add(router);
          const returnUrl =
            currentUrl && currentUrl !== '/' ? currentUrl : undefined;

          void router
            .navigate(['/login'], {
              queryParams: returnUrl ? { returnUrl } : undefined,
            })
            .finally(() => {
              redirectingRouters.delete(router);
            });
        }
      }

      return throwError(() => error);
    }),
  );
};
