import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { AuthProviders } from '../../../../../libs/models/api.models';
import { AuthService } from '../../../../../libs/services/api/auth.service';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import { ButtonComponent } from '../../../../shared/components/button/button.component';

/** Matches the backend rules (user.schema.js). */
export const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
export const PHONE_PATTERN = /^\+?[\d\s-]{7,20}$/;

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ButtonComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private auth = inject(AuthService);
  private notify = inject(NotifyService);

  isLoading = signal(false);
  providers = signal<AuthProviders>({ local: true, google: false, facebook: false });

  registerForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    phone_number: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(PASSWORD_PATTERN)]],
  });

  ngOnInit(): void {
    this.auth.providers().subscribe(p => this.providers.set(p));
  }

  registerOperation(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.notify.error('يرجى ملء جميع الحقول بشكل صحيح');
      return;
    }
    if (this.isLoading()) return;
    this.isLoading.set(true);
    const value = this.registerForm.getRawValue();
    const payload = { ...value, name: value.name.trim(), email: value.email.trim().toLowerCase() };

    // register, then sign in straight away
    this.auth
      .register(payload)
      .pipe(
        switchMap(() => this.auth.login(payload.email, payload.password)),
        switchMap(() => this.auth.loadProfile()),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: () => {
          this.notify.success('تم إنشاء حسابك بنجاح، أهلاً بك في المطعمون');
          this.router.navigateByUrl('/profile');
        },
        error: err => this.notify.error(err),
      });
  }

  oauth(provider: 'google' | 'facebook'): void {
    window.location.href = this.auth.oauthUrl(provider);
  }
}
