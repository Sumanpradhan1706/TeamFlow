import { HttpErrorResponse, HttpParams } from '@angular/common/http';
import { ApiError, ApiErrorResponse } from '../models';

/**
 * Joins API base URL and relative path without duplicate slashes.
 */
export function buildApiUrl(apiBaseUrl: string, path: string): string {
  const base = apiBaseUrl.endsWith('/') ? apiBaseUrl.slice(0, -1) : apiBaseUrl;
  return `${base}${path}`;
}

/**
 * Builds HttpParams ignoring null, undefined, and empty-string filter values.
 */
export function buildQueryParams(filters: Record<string, string | number | boolean | null | undefined>): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== null && value !== undefined && value !== '') {
      params = params.set(key, String(value));
    }
  }
  return params;
}

/**
 * Normalizes Angular HttpErrorResponse into TeamFlow ApiError.
 */
export function normalizeApiError(error: unknown): ApiError {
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
