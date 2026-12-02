import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { API_BASE_URL, API_ENDPOINTS } from '../config';
import { ApiResponse, DashboardSummary } from '../models';
import { buildApiUrl, normalizeApiError } from './api-http.util';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  getDashboard(): Observable<DashboardSummary> {
    return this.http
      .get<ApiResponse<DashboardSummary>>(buildApiUrl(this.apiBaseUrl, API_ENDPOINTS.dashboard))
      .pipe(
        map((res) => res.data),
        catchError((err: unknown) => throwError(() => normalizeApiError(err))),
      );
  }
}
