import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/models';
import { AuthService } from '../../../core/services';
import { resolveSafeReturnUrl } from '../auth-navigation.util';

const passwordsMatchValidator: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const password = group.get('password')?.value as string | undefined;
  const confirmPassword = group.get('confirmPassword')?.value as string | undefined;

  if (!password || !confirmPassword) {
    return null;
  }

  return password === confirmPassword ? null : { passwordsMismatch: true };
};

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly hidePassword = signal(true);
  protected readonly hideConfirmPassword = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly serverFieldErrors = signal<Record<string, string>>({});

  protected readonly form = this.fb.nonNullable.group(
    {
      firstName: ['', [Validators.required, Validators.maxLength(50)]],
      lastName: ['', [Validators.required, Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
      password: [
        '',
        [Validators.required, Validators.minLength(12), Validators.maxLength(100)],
      ],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordsMatchValidator },
  );

  protected togglePasswordVisibility(): void {
    this.hidePassword.update((hidden) => !hidden);
  }

  protected toggleConfirmPasswordVisibility(): void {
    this.hideConfirmPassword.update((hidden) => !hidden);
  }

  protected isPasswordMinLengthMet(): boolean {
    return this.form.controls.password.value.length >= 12;
  }

  protected getFieldError(
    controlName: 'firstName' | 'lastName' | 'email' | 'password' | 'confirmPassword',
  ): string | null {
    const serverError = this.serverFieldErrors()[controlName];
    if (serverError) {
      return serverError;
    }

    const control = this.form.controls[controlName];
    const interacted = control.touched || control.dirty;

    if (
      controlName === 'confirmPassword' &&
      interacted &&
      this.form.hasError('passwordsMismatch') &&
      !control.hasError('required')
    ) {
      return 'Passwords do not match.';
    }

    if (!control.invalid || !interacted) {
      return null;
    }

    if (control.hasError('required')) {
      return switchRequiredMessage(controlName);
    }
    if (control.hasError('email')) {
      return 'Enter a valid email address.';
    }
    if (control.hasError('minlength')) {
      return 'Password must be at least 12 characters.';
    }
    if (control.hasError('maxlength')) {
      const limit = controlName === 'firstName' || controlName === 'lastName' ? 50 : 100;
      return `Must not exceed ${limit} characters.`;
    }

    return null;
  }

  protected onSubmit(): void {
    if (this.isSubmitting()) {
      return;
    }

    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.serverFieldErrors.set({});

    const { firstName, lastName, email, password } = this.form.getRawValue();

    this.authService
      .register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSubmitting.set(false)),
      )
      .subscribe({
        next: () => {
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          void this.router.navigateByUrl(resolveSafeReturnUrl(returnUrl));
        },
        error: (err: ApiError) => {
          this.errorMessage.set(
            err.message || 'Unable to create your account. Please try again.',
          );
          if (err.validationErrors) {
            this.serverFieldErrors.set(err.validationErrors);
          }
        },
      });
  }
}

function switchRequiredMessage(
  controlName: 'firstName' | 'lastName' | 'email' | 'password' | 'confirmPassword',
): string {
  switch (controlName) {
    case 'firstName':
      return 'First name is required.';
    case 'lastName':
      return 'Last name is required.';
    case 'email':
      return 'Email is required.';
    case 'password':
      return 'Password is required.';
    case 'confirmPassword':
      return 'Please confirm your password.';
  }
}
