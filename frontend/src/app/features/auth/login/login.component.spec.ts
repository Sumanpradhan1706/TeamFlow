import { Component } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { authGuard, guestGuard } from '../../../core/guards';
import { apiCredentialsInterceptor, authErrorInterceptor } from '../../../core/interceptors';
import { AuthUser } from '../../../core/models';
import { AuthService } from '../../../core/services';
import { resolveSafeReturnUrl } from '../auth-navigation.util';
import { LoginComponent } from './login.component';

@Component({ standalone: true, template: '<p>Dashboard Loaded</p>' })
class DummyDashboardComponent {}

describe('LoginComponent', () => {
  const mockUser: AuthUser = {
    userId: 1,
    firstName: 'Elena',
    lastName: 'Rostova',
    email: 'elena@teamflow.io',
    role: 'ADMIN',
  };

  function setup(returnUrl: string | null = null) {
    const authServiceMock = {
      login: vi.fn().mockReturnValue(of(mockUser)),
    };

    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(returnUrl ? { returnUrl } : {}),
            },
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(LoginComponent);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    return { fixture, authServiceMock, router };
  }

  it('validates required email and password before submitting', () => {
    const { fixture, authServiceMock } = setup();
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(authServiceMock.login).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Email is required.');
    expect(fixture.nativeElement.textContent).toContain('Password is required.');
  });

  it('toggles password visibility', () => {
    const { fixture } = setup();
    const passwordInput = fixture.nativeElement.querySelector('#login-password') as HTMLInputElement;
    const toggleBtn = fixture.nativeElement.querySelector('.visibility-btn') as HTMLButtonElement;

    expect(passwordInput.type).toBe('password');
    toggleBtn.click();
    fixture.detectChanges();
    expect(passwordInput.type).toBe('text');
  });

  it('submits valid credentials and redirects to safe returnUrl', () => {
    const { fixture, authServiceMock, router } = setup('/projects');
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const emailInput = fixture.nativeElement.querySelector('#login-email') as HTMLInputElement;
    const passwordInput = fixture.nativeElement.querySelector('#login-password') as HTMLInputElement;
    emailInput.value = 'elena@teamflow.io';
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'secretpassword123';
    passwordInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(authServiceMock.login).toHaveBeenCalledWith({
      email: 'elena@teamflow.io',
      password: 'secretpassword123',
    });
    expect(navigateSpy).toHaveBeenCalledWith('/projects');
  });

  it('displays backend error message when login fails', () => {
    const { fixture, authServiceMock } = setup();
    authServiceMock.login.mockReturnValue(
      throwError(() => ({
        status: 401,
        error: 'Unauthorized',
        message: 'Invalid email or password',
      })),
    );

    const emailInput = fixture.nativeElement.querySelector('#login-email') as HTMLInputElement;
    const passwordInput = fixture.nativeElement.querySelector('#login-password') as HTMLInputElement;
    emailInput.value = 'elena@teamflow.io';
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'wrongpassword';
    passwordInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.auth-alert')?.textContent).toContain(
      'Invalid email or password',
    );
  });

  it('sanitizes unsafe returnUrl values', () => {
    expect(resolveSafeReturnUrl('/projects?tab=active')).toBe('/projects?tab=active');
    expect(resolveSafeReturnUrl('//evil.com')).toBe('/dashboard');
    expect(resolveSafeReturnUrl('https://evil.com')).toBe('/dashboard');
    expect(resolveSafeReturnUrl('/login')).toBe('/dashboard');
    expect(resolveSafeReturnUrl(null)).toBe('/dashboard');
  });
});

describe('Login end-to-end Angular flow (with real AuthService & guards)', () => {
  it('completes CSRF -> POST /api/auth/login -> navigates to /dashboard', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
          { path: 'dashboard', component: DummyDashboardComponent, canActivate: [authGuard] },
        ]),
        provideHttpClient(withInterceptors([apiCredentialsInterceptor, authErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    const router = TestBed.inject(Router);
    const httpMock = TestBed.inject(HttpTestingController);
    const authService = TestBed.inject(AuthService);

    // 1. Navigate to /login -> guestGuard checks /api/auth/me -> 401
    const navPromise = router.navigateByUrl('/login');
    await new Promise((resolve) => setTimeout(resolve, 0));
    const meReq = httpMock.expectOne('/api/auth/me');
    meReq.flush(
      { status: 401, error: 'Unauthorized', message: 'Authentication is required' },
      { status: 401, statusText: 'Unauthorized' },
    );
    await navPromise;
    expect(router.url).toBe('/login');

    // 2. Render LoginComponent and click Sign In button
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const emailInput = fixture.nativeElement.querySelector('#login-email') as HTMLInputElement;
    const passwordInput = fixture.nativeElement.querySelector('#login-password') as HTMLInputElement;
    const submitBtn = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;

    emailInput.value = 'elena@teamflow.io';
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'Password123!';
    passwordInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(submitBtn.disabled).toBe(false);
    submitBtn.click();

    // 3. CSRF initialized -> POST /api/auth/login -> navigate to /dashboard
    const csrfReq = httpMock.expectOne('/api/auth/csrf');
    expect(csrfReq.request.method).toBe('GET');
    expect(csrfReq.request.withCredentials).toBe(true);
    csrfReq.flush(null);

    const loginReq = httpMock.expectOne('/api/auth/login');
    expect(loginReq.request.method).toBe('POST');
    expect(loginReq.request.withCredentials).toBe(true);
    loginReq.flush({
      success: true,
      message: 'Login successful',
      data: {
        userId: 1,
        firstName: 'Elena',
        lastName: 'Rostova',
        email: 'elena@teamflow.io',
        role: 'ADMIN',
      },
    });

    await fixture.whenStable();
    httpMock.verify();

    expect(authService.isAuthenticated()).toBe(true);
    expect(router.url).toBe('/dashboard');
  });
});
