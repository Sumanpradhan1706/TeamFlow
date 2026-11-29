/**
 * Standard TeamFlow backend API response envelope.
 */
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

/**
 * Structured error payload returned by the Spring Boot GlobalExceptionHandler.
 */
export interface ApiErrorResponse {
  status: number;
  error: string;
  message: string;
  path: string;
  timestamp: string;
  validationErrors?: Record<string, string>;
}

/**
 * Normalized client-side error representation for service consumers.
 */
export interface ApiError {
  status: number;
  error: string;
  message: string;
  validationErrors?: Record<string, string>;
}
