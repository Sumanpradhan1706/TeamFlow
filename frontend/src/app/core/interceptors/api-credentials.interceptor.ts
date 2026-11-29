import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL } from '../config';

/**
 * Checks whether a request URL targets the configured TeamFlow API.
 * Ensures credentials and CSRF headers are never attached to unrelated external domains.
 */
export function isTeamFlowApiRequest(requestUrl: string, apiBaseUrl: string): boolean {
  if (!requestUrl || !apiBaseUrl) {
    return false;
  }

  const normalizedBase = apiBaseUrl.endsWith('/')
    ? apiBaseUrl.slice(0, -1)
    : apiBaseUrl;

  if (!normalizedBase) {
    return false;
  }

  // Reject protocol-relative URLs when base is a relative path
  if (normalizedBase.startsWith('/') && requestUrl.startsWith('//')) {
    return false;
  }

  return (
    requestUrl === normalizedBase ||
    requestUrl.startsWith(`${normalizedBase}/`) ||
    requestUrl.startsWith(`${normalizedBase}?`)
  );
}

/**
 * Functional HTTP interceptor that enables `withCredentials: true`
 * exclusively for TeamFlow API requests so HttpOnly JWT cookies and
 * XSRF cookies are sent on same-site/proxied API calls.
 */
export const apiCredentialsInterceptor: HttpInterceptorFn = (req, next) => {
  const apiBaseUrl = inject(API_BASE_URL);

  if (!isTeamFlowApiRequest(req.url, apiBaseUrl)) {
    return next(req);
  }

  if (req.withCredentials) {
    return next(req);
  }

  return next(req.clone({ withCredentials: true }));
};
