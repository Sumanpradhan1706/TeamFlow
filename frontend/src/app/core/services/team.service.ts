import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { API_BASE_URL, API_ENDPOINTS } from '../config';
import { ApiResponse, TeamMember, UserRole } from '../models';
import { buildApiUrl, buildQueryParams, normalizeApiError } from './api-http.util';

export interface TeamFilterParams {
  department?: string;
  role?: UserRole | '';
  search?: string;
}

@Injectable({
  providedIn: 'root',
})
export class TeamService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  getTeamMembers(filters: TeamFilterParams = {}): Observable<TeamMember[]> {
    const params = buildQueryParams({
      department: filters.department,
      role: filters.role,
      search: filters.search?.trim(),
    });

    return this.http
      .get<ApiResponse<TeamMember[]>>(buildApiUrl(this.apiBaseUrl, API_ENDPOINTS.teams), { params })
      .pipe(
        map((res) => res.data),
        catchError((err: unknown) => throwError(() => normalizeApiError(err))),
      );
  }
}
