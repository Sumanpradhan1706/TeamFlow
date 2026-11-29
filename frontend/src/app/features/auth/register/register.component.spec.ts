import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthUser } from '../../../core/models';
import { AuthService } from '../../../core/services';
import { RegisterComponent } from './register.component';

describe('RegisterComponent', () => {
  const mockUser: AuthUser = {
    userId: 2,
    firstName: 'Marcus',
    lastName: 'Vance',
    email: 'marcus@teamflow.io',
    role: 'TEAM_MEMBER',
  };

  function setup() {
    const authServiceMock = {
      register: vi.fn().mockReturnValue(of(mockUser)),
    };

    TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({}),
            },
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(RegisterComponent);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    return { fixture, authServiceMock, router };
  }

  function setInput(fixture: { nativeElement: HTMLElement }, selector: string, value: string) {
    const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  it('enforces 12-character minimum password and matching confirmPassword', () => {
    const { fixture, authServiceMock } = setup();

    setInput(fixture, '#register-first-name', 'Marcus');
    setInput(fixture, '#register-last-name', 'Vance');
    setInput(fixture, '#register-email', 'marcus@teamflow.io');
    setInput(fixture, '#register-password', 'shortpass');
    setInput(fixture, '#register-confirm-password', 'differentpass');
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(authServiceMock.register).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Password must be at least 12 characters.');
    expect(fixture.nativeElement.textContent).toContain('Passwords do not match.');
  });

  it('submits valid registration payload without confirmPassword and navigates to /dashboard', () => {
    const { fixture, authServiceMock, router } = setup();
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    setInput(fixture, '#register-first-name', 'Marcus');
    setInput(fixture, '#register-last-name', 'Vance');
    setInput(fixture, '#register-email', 'marcus@teamflow.io');
    setInput(fixture, '#register-password', 'StrongPassword123!');
    setInput(fixture, '#register-confirm-password', 'StrongPassword123!');
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(authServiceMock.register).toHaveBeenCalledWith({
      firstName: 'Marcus',
      lastName: 'Vance',
      email: 'marcus@teamflow.io',
      password: 'StrongPassword123!',
    });
    expect(navigateSpy).toHaveBeenCalledWith('/dashboard');
  });

  it('displays backend conflict/validation errors', () => {
    const { fixture, authServiceMock } = setup();
    authServiceMock.register.mockReturnValue(
      throwError(() => ({
        status: 409,
        error: 'Conflict',
        message: 'An account with this email already exists',
        validationErrors: {
          email: 'Email already registered',
        },
      })),
    );

    setInput(fixture, '#register-first-name', 'Marcus');
    setInput(fixture, '#register-last-name', 'Vance');
    setInput(fixture, '#register-email', 'marcus@teamflow.io');
    setInput(fixture, '#register-password', 'StrongPassword123!');
    setInput(fixture, '#register-confirm-password', 'StrongPassword123!');
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.auth-alert')?.textContent).toContain(
      'An account with this email already exists',
    );
    expect(fixture.nativeElement.textContent).toContain('Email already registered');
  });
});
