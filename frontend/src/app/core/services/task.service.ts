import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, switchMap, throwError } from 'rxjs';
import { API_BASE_URL, API_ENDPOINTS } from '../config';
import {
  ApiResponse,
  CreateTaskRequest,
  TaskItem,
  TaskPriority,
  TaskStatus,
  UpdateTaskRequest,
} from '../models';
import { buildApiUrl, buildQueryParams, normalizeApiError } from './api-http.util';
import { AuthService } from './auth.service';

export interface TaskFilterParams {
  projectId?: number | null;
  status?: TaskStatus | '';
  priority?: TaskPriority | '';
  assigneeId?: number | null;
  search?: string;
}

@Injectable({
  providedIn: 'root',
})
export class TaskService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly authService = inject(AuthService);

  getTasks(filters: TaskFilterParams = {}): Observable<TaskItem[]> {
    const params = buildQueryParams({
      projectId: filters.projectId,
      status: filters.status,
      priority: filters.priority,
      assigneeId: filters.assigneeId,
      search: filters.search?.trim(),
    });

    return this.http
      .get<ApiResponse<TaskItem[]>>(buildApiUrl(this.apiBaseUrl, API_ENDPOINTS.tasks), { params })
      .pipe(
        map((res) => res.data),
        catchError((err: unknown) => throwError(() => normalizeApiError(err))),
      );
  }

  getTaskById(id: number): Observable<TaskItem> {
    return this.http
      .get<ApiResponse<TaskItem>>(buildApiUrl(this.apiBaseUrl, `${API_ENDPOINTS.tasks}/${id}`))
      .pipe(
        map((res) => res.data),
        catchError((err: unknown) => throwError(() => normalizeApiError(err))),
      );
  }

  createTask(payload: CreateTaskRequest): Observable<TaskItem> {
    return this.authService.initializeCsrf().pipe(
      switchMap(() =>
        this.http.post<ApiResponse<TaskItem>>(
          buildApiUrl(this.apiBaseUrl, API_ENDPOINTS.tasks),
          payload,
        ),
      ),
      map((res) => res.data),
      catchError((err: unknown) => throwError(() => normalizeApiError(err))),
    );
  }

  updateTask(id: number, payload: UpdateTaskRequest): Observable<TaskItem> {
    return this.authService.initializeCsrf().pipe(
      switchMap(() =>
        this.http.put<ApiResponse<TaskItem>>(
          buildApiUrl(this.apiBaseUrl, `${API_ENDPOINTS.tasks}/${id}`),
          payload,
        ),
      ),
      map((res) => res.data),
      catchError((err: unknown) => throwError(() => normalizeApiError(err))),
    );
  }

  deleteTask(id: number): Observable<void> {
    return this.authService.initializeCsrf().pipe(
      switchMap(() =>
        this.http.delete<ApiResponse<void>>(
          buildApiUrl(this.apiBaseUrl, `${API_ENDPOINTS.tasks}/${id}`),
        ),
      ),
      map(() => undefined),
      catchError((err: unknown) => throwError(() => normalizeApiError(err))),
    );
  }
}
