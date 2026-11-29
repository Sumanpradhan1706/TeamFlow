import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services';

/**
 * Protects authenticated routes.
 * Uses cached session state when already initialized to avoid repeated `/api/auth/me` calls.
 * Redirects unauthenticated users to `/login` with the attempted URL as `returnUrl`.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  if (authService.authInitialized()) {
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url },
    });
  }

  return authService.getCurrentUser().pipe(
    map((user) =>
      user !== null
        ? true
        : router.createUrlTree(['/login'], {
            queryParams: { returnUrl: state.url },
          }),
    ),
    catchError(() =>
      of(
        router.createUrlTree(['/login'], {
          queryParams: { returnUrl: state.url },
        }),
      ),
    ),
  );
};

/**
 * Prevents already-authenticated users from visiting guest-only routes like `/login` and `/register`.
 */
export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return router.createUrlTree(['/dashboard']);
  }

  if (authService.authInitialized()) {
    return true;
  }

  return authService.getCurrentUser().pipe(
    map((user) => (user !== null ? router.createUrlTree(['/dashboard']) : true)),
    catchError(() => of(true)),
  );
};
