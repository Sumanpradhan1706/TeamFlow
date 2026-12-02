import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

/**
 * Injection token for the TeamFlow backend API base URL.
 * Defaults to `environment.apiBaseUrl` ('/api' for local dev proxy and same-origin prod).
 */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => DEFAULT_API_BASE_URL,
});

/**
 * Default base URL for the backend Spring Boot REST API.
 */
export const DEFAULT_API_BASE_URL = environment.apiBaseUrl;

/**
 * Centralized API endpoints map for consistent URL path resolution across services.
 */
export const API_ENDPOINTS = {
  auth: {
    csrf: '/auth/csrf',
    login: '/auth/login',
    register: '/auth/register',
    me: '/auth/me',
    logout: '/auth/logout',
  },
  dashboard: '/dashboard',
  projects: '/projects',
  tasks: '/tasks',
  teams: '/teams',
  notifications: '/notifications',
  activity: '/activity',
  calendar: '/calendar',
  users: '/users',
} as const;
