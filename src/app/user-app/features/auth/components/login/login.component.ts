import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, of, switchMap } from 'rxjs';
import { AuthProviders, User } from '../../../../../libs/models/api.models';
import { AuthService } from '../../../../../libs/services/api/auth.service';
import { ButtonComponent, IconComponent } from '../../../../../libs/ui/design';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import { AppError } from '../../../../../libs/utils/errors';
import { AuthStatusDialogComponent } from '../../shared/auth-ui.components';
import { AUTH_IMG, REMEMBER_KEY, isOffline, isUnexpected } from '../../shared/auth-utils';
import { AuthShellComponent } from '../auth-shell/auth-shell.component';

/** Classic-look input (login-4 / login-tab / login-mobile): 32px, #D9D9D9 border, r10, 10px #BEDACC placeholder. */
export const CLASSIC_INPUT =
  'mt-0 block h-8 w-full rounded-10 border border-[#D9D9D9] bg-transparent px-5 py-0 text-[13px] text-ink placeholder:text-[10px] placeholder:text-primary-200 ' +
  'transition focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-100';

/** Sign in (login-4, login-tab, login-mobile). */
@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, ButtonComponent, IconComponent, AuthShellComponent, AuthStatusDialogComponent],
  templateUrl: './login.component.html',
})
export class LoginComponent implements OnInit {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);
  private notify = inject(NotifyService);

  readonly inputClass = CLASSIC_INPUT;
  readonly img = AUTH_IMG;
  loading = signal(false);
  showPassword = signal(false);
  serverError = signal<string | null>(null);
  statusOpen = signal(false);
  statusKind = signal<'error' | 'offline'>('error');
  providers = signal<AuthProviders>({ local: true, google: false, facebook: false });

  form = inject(FormBuilder).nonNullable.group({
    email: [localStorage.getItem(REMEMBER_KEY) ?? '', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
    remember: [!!localStorage.getItem(REMEMBER_KEY)],
  });

  ngOnInit(): void {
    this.auth.providers().subscribe(p => this.providers.set(p));
  }

  invalid(name: 'email' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.loading()) return;
    this.serverError.set(null);
    this.loading.set(true);
    const { password, remember } = this.form.getRawValue();
    const email = this.form.getRawValue().email.trim().toLowerCase();

    this.auth
      .login(email, password)
      .pipe(
        // AS BUILT: login returns the user; fall back to the profile for older responses
        switchMap(user => (user ? of(user) : this.auth.loadProfile())),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (user: User) => {
          if (remember) localStorage.setItem(REMEMBER_KEY, email);
          else localStorage.removeItem(REMEMBER_KEY);
          this.notify.success(`أهلاً ${user.name}`);
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          this.router.navigateByUrl(returnUrl || (user.role === 'admin' ? '/admin' : '/profile'));
        },
        error: (e: AppError) => {
          if (e.code === 'EMAIL_NOT_VERIFIED') {
            // the API has just sent a fresh code
            this.router.navigate(['/auth/verify'], { queryParams: { email: e.data?.email || email } });
          } else if (isOffline(e) || isUnexpected(e)) {
            this.statusKind.set(isOffline(e) ? 'offline' : 'error');
            this.statusOpen.set(true);
          } else {
            this.serverError.set(e.message);
          }
        },
      });
  }

  retry(): void {
    this.statusOpen.set(false);
    this.submit();
  }

  goHome(): void {
    this.statusOpen.set(false);
    this.router.navigateByUrl('/home');
  }

  google(): void {
    window.location.href = this.auth.oauthUrl('google');
  }
}
