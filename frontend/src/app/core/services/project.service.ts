import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, switchMap, throwError } from 'rxjs';
import { API_BASE_URL, API_ENDPOINTS } from '../config';
import {
  ApiResponse,
  CreateProjectRequest,
  Project,
  ProjectStatus,
  UpdateProjectRequest,
} from '../models';
import { buildApiUrl, buildQueryParams, normalizeApiError } from './api-http.util';
import { AuthService } from './auth.service';

export interface ProjectFilterParams {
  status?: ProjectStatus | '';
  search?: string;
}

@Injectable({
  providedIn: 'root',
})
export class ProjectService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly authService = inject(AuthService);

  getProjects(filters: ProjectFilterParams = {}): Observable<Project[]> {
    const params = buildQueryParams({
      status: filters.status,
      search: filters.search?.trim(),
    });

    return this.http
      .get<ApiResponse<Project[]>>(buildApiUrl(this.apiBaseUrl, API_ENDPOINTS.projects), { params })
      .pipe(
        map((res) => res.data),
        catchError((err: unknown) => throwError(() => normalizeApiError(err))),
      );
  }

  getProjectById(id: number): Observable<Project> {
    return this.http
      .get<ApiResponse<Project>>(buildApiUrl(this.apiBaseUrl, `${API_ENDPOINTS.projects}/${id}`))
      .pipe(
        map((res) => res.data),
        catchError((err: unknown) => throwError(() => normalizeApiError(err))),
      );
  }

  createProject(payload: CreateProjectRequest): Observable<Project> {
    return this.authService.initializeCsrf().pipe(
      switchMap(() =>
        this.http.post<ApiResponse<Project>>(
          buildApiUrl(this.apiBaseUrl, API_ENDPOINTS.projects),
          payload,
        ),
      ),
      map((res) => res.data),
      catchError((err: unknown) => throwError(() => normalizeApiError(err))),
    );
  }

  updateProject(id: number, payload: UpdateProjectRequest): Observable<Project> {
    return this.authService.initializeCsrf().pipe(
      switchMap(() =>
        this.http.put<ApiResponse<Project>>(
          buildApiUrl(this.apiBaseUrl, `${API_ENDPOINTS.projects}/${id}`),
          payload,
        ),
      ),
      map((res) => res.data),
      catchError((err: unknown) => throwError(() => normalizeApiError(err))),
    );
  }

  deleteProject(id: number): Observable<void> {
    return this.authService.initializeCsrf().pipe(
      switchMap(() =>
        this.http.delete<ApiResponse<void>>(
          buildApiUrl(this.apiBaseUrl, `${API_ENDPOINTS.projects}/${id}`),
        ),
      ),
      map(() => undefined),
      catchError((err: unknown) => throwError(() => normalizeApiError(err))),
    );
  }
}
