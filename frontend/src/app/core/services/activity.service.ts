import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { API_BASE_URL, API_ENDPOINTS } from '../config';
import { ActivityItem, ApiResponse } from '../models';
import { buildApiUrl, buildQueryParams, normalizeApiError } from './api-http.util';

@Injectable({
  providedIn: 'root',
})
export class ActivityService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  getRecentActivity(limit = 20): Observable<ActivityItem[]> {
    const params = buildQueryParams({ limit });

    return this.http
      .get<ApiResponse<ActivityItem[]>>(buildApiUrl(this.apiBaseUrl, API_ENDPOINTS.activity), {
        params,
      })
      .pipe(
        map((res) => res.data),
        catchError((err: unknown) => throwError(() => normalizeApiError(err))),
      );
  }
}
