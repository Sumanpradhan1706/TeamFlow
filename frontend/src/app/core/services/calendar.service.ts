import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { API_BASE_URL, API_ENDPOINTS } from '../config';
import { ApiResponse, CalendarEvent, CalendarEventType } from '../models';
import { buildApiUrl, buildQueryParams, normalizeApiError } from './api-http.util';

export interface CalendarFilterParams {
  projectId?: number | null;
  type?: CalendarEventType | '';
}

@Injectable({
  providedIn: 'root',
})
export class CalendarService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  getCalendarEvents(filters: CalendarFilterParams = {}): Observable<CalendarEvent[]> {
    const params = buildQueryParams({
      projectId: filters.projectId,
      type: filters.type,
    });

    return this.http
      .get<ApiResponse<CalendarEvent[]>>(buildApiUrl(this.apiBaseUrl, API_ENDPOINTS.calendar), {
        params,
      })
      .pipe(
        map((res) => res.data),
        catchError((err: unknown) => throwError(() => normalizeApiError(err))),
      );
  }
}
