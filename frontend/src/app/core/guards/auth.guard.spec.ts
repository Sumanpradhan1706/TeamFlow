import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  GuardResult,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../services';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  const mockRoute = {} as ActivatedRouteSnapshot;
  const mockState = { url: '/projects' } as RouterStateSnapshot;

  it('allows access when already authenticated without calling getCurrentUser', () => {
    const authServiceMock = {
      isAuthenticated: () => true,
      authInitialized: () => true,
      getCurrentUser: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
      ],
    });

    const result = TestBed.runInInjectionContext(() => authGuard(mockRoute, mockState));
    expect(result).toBe(true);
    expect(authServiceMock.getCurrentUser).not.toHaveBeenCalled();
  });

  it('redirects to /login when session check returns null', () => {
    const authServiceMock = {
      isAuthenticated: () => false,
      authInitialized: () => false,
      getCurrentUser: () => of(null),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
      ],
    });

    const router = TestBed.inject(Router);
    let guardResult: GuardResult | undefined;

    const observable = TestBed.runInInjectionContext(() => authGuard(mockRoute, mockState));
    if (typeof observable === 'object' && observable !== null && 'subscribe' in observable) {
      observable.subscribe((res) => {
        guardResult = res;
      });
    }

    expect(guardResult instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(guardResult as UrlTree)).toBe('/login?returnUrl=%2Fprojects');
  });
});
