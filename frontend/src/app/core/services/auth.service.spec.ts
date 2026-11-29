import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiCredentialsInterceptor } from '../interceptors';
import { AuthUser } from '../models';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  const mockUser: AuthUser = {
    userId: 1,
    firstName: 'Elena',
    lastName: 'Rostova',
    email: 'elena@teamflow.io',
    role: 'ADMIN',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiCredentialsInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('initializes CSRF before login and sets currentUser', () => {
    let result: AuthUser | undefined;
    service.login({ email: 'elena@teamflow.io', password: 'password1234' }).subscribe((user) => {
      result = user;
    });

    const csrfReq = httpMock.expectOne('/api/auth/csrf');
    expect(csrfReq.request.method).toBe('GET');
    expect(csrfReq.request.withCredentials).toBe(true);
    csrfReq.flush(null);

    const loginReq = httpMock.expectOne('/api/auth/login');
    expect(loginReq.request.method).toBe('POST');
    expect(loginReq.request.withCredentials).toBe(true);
    loginReq.flush({ success: true, message: 'Login successful', data: mockUser });

    expect(result).toEqual(mockUser);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.currentUser()).toEqual(mockUser);
  });

  it('caches getCurrentUser result to avoid repeated /me requests', () => {
    let firstResult: AuthUser | null | undefined;
    service.getCurrentUser().subscribe((user) => {
      firstResult = user;
    });

    const meReq = httpMock.expectOne('/api/auth/me');
    expect(meReq.request.method).toBe('GET');
    meReq.flush({ success: true, data: mockUser });
    expect(firstResult).toEqual(mockUser);

    let secondResult: AuthUser | null | undefined;
    service.getCurrentUser().subscribe((user) => {
      secondResult = user;
    });
    httpMock.expectNone('/api/auth/me');
    expect(secondResult).toEqual(mockUser);
  });

  it('returns null on 401 from /me and marks authInitialized', () => {
    let result: AuthUser | null | undefined;
    service.getCurrentUser().subscribe((user) => {
      result = user;
    });

    const meReq = httpMock.expectOne('/api/auth/me');
    meReq.flush({ status: 401, error: 'Unauthorized', message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(result).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.authInitialized()).toBe(true);
  });

  it('clears user state on logout and invalidates CSRF for subsequent auth', () => {
    service.getCurrentUser().subscribe();
    httpMock.expectOne('/api/auth/me').flush({ success: true, data: mockUser });
    expect(service.isAuthenticated()).toBe(true);

    service.logout().subscribe();
    httpMock.expectOne('/api/auth/csrf').flush(null);
    const logoutReq = httpMock.expectOne('/api/auth/logout');
    expect(logoutReq.request.method).toBe('POST');
    logoutReq.flush({ success: true, message: 'Logout successful', data: null });

    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUser()).toBeNull();

    // Subsequent login must re-initialize CSRF after logout
    service.login({ email: 'elena@teamflow.io', password: 'password1234' }).subscribe();
    httpMock.expectOne('/api/auth/csrf').flush(null);
    httpMock.expectOne('/api/auth/login').flush({ success: true, data: mockUser });
  });

  it('deduplicates concurrent initializeCsrf requests', () => {
    let completedCount = 0;
    service.initializeCsrf().subscribe(() => {
      completedCount++;
    });
    service.initializeCsrf().subscribe(() => {
      completedCount++;
    });

    const csrfReq = httpMock.expectOne('/api/auth/csrf');
    csrfReq.flush(null);

    expect(completedCount).toBe(2);
  });

  it('re-initializes CSRF after a 403 response on login', () => {
    service.login({ email: 'elena@teamflow.io', password: 'password1234' }).subscribe({
      error: () => undefined,
    });
    httpMock.expectOne('/api/auth/csrf').flush(null);
    httpMock
      .expectOne('/api/auth/login')
      .flush({ status: 403, message: 'Invalid CSRF' }, { status: 403, statusText: 'Forbidden' });

    // Next attempt should fetch /api/auth/csrf again
    service.login({ email: 'elena@teamflow.io', password: 'password1234' }).subscribe();
    httpMock.expectOne('/api/auth/csrf').flush(null);
    httpMock.expectOne('/api/auth/login').flush({ success: true, data: mockUser });
    expect(service.isAuthenticated()).toBe(true);
  });
});
