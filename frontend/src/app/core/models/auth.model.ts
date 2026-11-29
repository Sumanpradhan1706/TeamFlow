/**
 * Platform roles matching backend com.teamflow.security.Role.
 */
export type UserRole = 'ADMIN' | 'PROJECT_MANAGER' | 'TEAM_MEMBER';

/**
 * Authenticated user profile returned by /api/auth/login, /api/auth/register, and /api/auth/me.
 * Matches backend com.teamflow.dto.response.AuthResponse.
 */
export interface AuthUser {
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
}

/**
 * Login payload matching backend com.teamflow.dto.request.LoginRequest.
 */
export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * Registration payload matching backend com.teamflow.dto.request.RegisterRequest.
 */
export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}
