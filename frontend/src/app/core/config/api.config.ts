import { InjectionToken } from '@angular/core';

/**
 * Injection token for the TeamFlow backend API base URL.
 * Defaults to 'http://localhost:8080/api' for local development.
 * Can be provided with a different value in app.config.ts or per environment.
 */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => DEFAULT_API_BASE_URL,
});

/**
 * Default development base URL for the backend Spring Boot REST API.
 */
export const DEFAULT_API_BASE_URL = 'http://localhost:8080/api';

/**
 * Centralized API endpoints map for consistent URL path resolution across services.
 */
export const API_ENDPOINTS = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    me: '/auth/me',
  },
  projects: '/projects',
  tasks: '/tasks',
  teams: '/teams',
  users: '/users',
} as const;
