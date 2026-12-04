import { Component } from '@angular/core';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthUser } from '../models';
import { AuthService } from '../services';
import { apiCredentialsInterceptor } from './api-credentials.interceptor';
import { authErrorInterceptor } from './auth-error.interceptor';

@Component({ standalone: true, template: '' })
class TestDummyRouteComponent {}

describe('authErrorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: Router;

  const mockUser: AuthUser = {
    userId: 1,
    firstName: 'Elena',
    lastName: 'Rostova',
    email: 'elena@teamflow.io',
    role: 'ADMIN',
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: TestDummyRouteComponent },
          { path: 'projects', component: TestDummyRouteComponent },
        ]),
        provideHttpClient(
          withInterceptors([apiCredentialsInterceptor, authErrorInterceptor]),
        ),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);

    await router.navigateByUrl('/projects');

    // Hydrate authenticated state
    authService.getCurrentUser().subscribe();
    httpMock.expectOne('/api/auth/me').flush({ success: true, data: mockUser });
    expect(authService.isAuthenticated()).toBe(true);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('clears session state and redirects to /login with returnUrl on business API 401', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    http.get('/api/projects').subscribe({ error: () => undefined });
    httpMock
      .expectOne('/api/projects')
      .flush({ status: 401, message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(authService.isAuthenticated()).toBe(false);
    expect(authService.currentUser()).toBeNull();
    expect(navigateSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/projects' },
    });
  });

  it('prevents repeated redirects when multiple concurrent business API calls return 401', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockReturnValue(new Promise(() => undefined));

    http.get('/api/projects').subscribe({ error: () => undefined });
    http.get('/api/tasks').subscribe({ error: () => undefined });

    httpMock
      .expectOne('/api/projects')
      .flush({ status: 401 }, { status: 401, statusText: 'Unauthorized' });
    httpMock
      .expectOne('/api/tasks')
      .flush({ status: 401 }, { status: 401, statusText: 'Unauthorized' });

    expect(authService.isAuthenticated()).toBe(false);
    expect(navigateSpy).toHaveBeenCalledTimes(1);
  });

  it('does not redirect on /api/auth/login 401', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    authService.login({ email: 'elena@teamflow.io', password: 'wrong-password' }).subscribe({
      error: () => undefined,
    });
    httpMock.expectOne('/api/auth/csrf').flush(null);
    httpMock
      .expectOne('/api/auth/login')
      .flush({ status: 401, message: 'Invalid credentials' }, { status: 401, statusText: 'Unauthorized' });

    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('does not redirect on /api/auth/me errors', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    authService.getCurrentUser(true).subscribe({ error: () => undefined });
    httpMock
      .expectOne('/api/auth/me')
      .flush({ status: 500, message: 'Server error' }, { status: 500, statusText: 'Internal Server Error' });

    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('does not clear authentication state or redirect on 403, and invalidates CSRF', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const invalidateSpy = vi.spyOn(authService, 'invalidateCsrf');

    http.post('/api/projects', { name: 'Test' }).subscribe({ error: () => undefined });
    httpMock
      .expectOne('/api/projects')
      .flush({ status: 403, message: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });

    expect(authService.isAuthenticated()).toBe(true);
    expect(authService.currentUser()).toEqual(mockUser);
    expect(navigateSpy).not.toHaveBeenCalled();
    expect(invalidateSpy).toHaveBeenCalledTimes(1);
  });
});
