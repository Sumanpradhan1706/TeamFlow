import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthUser } from '../../../core/models';
import { AuthService } from '../../../core/services';
import { resolveSafeReturnUrl } from '../auth-navigation.util';
import { LoginComponent } from './login.component';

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
