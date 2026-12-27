import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, finalize, startWith } from 'rxjs';
import { AuthProviders, ReferralSource } from '../../../../../libs/models/api.models';
import { AuthService } from '../../../../../libs/services/api/auth.service';
import { ButtonComponent, IconComponent, PasswordChecklistComponent, PasswordFieldComponent, TextFieldComponent, strongPassword } from '../../../../../libs/ui/design';
import { AppError } from '../../../../../libs/utils/errors';
import { AuthBackComponent, AuthHeadingComponent, AuthStatusDialogComponent, TermsDialogComponent } from '../../shared/auth-ui.components';
import { AUTH_IMG, DESKTOP_QUERY, isOffline, isUnexpected, mediaSignal } from '../../shared/auth-utils';
import { OtpStepComponent } from '../../shared/otp-step.component';
import { AuthShellComponent } from '../auth-shell/auth-shell.component';
import { CLASSIC_INPUT } from '../login/login.component';

type Step = 'form' | 'code' | 'survey';

/**
 * Volunteer sign-up: signup-1 (form; auth-t1 / signup-m1 below 1024) → signup-2/3 (OTP, verify-email starts the session)
 * → signup-4 (referral survey) → signup-sec3 (success). signup-sec1 / sec2 are the error / offline dialogs.
 * Also serves /auth/verify?email=… (login answered EMAIL_NOT_VERIFIED, a code was already sent).
 */
@Component({
  selector: 'app-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule, RouterLink, ButtonComponent, IconComponent, TextFieldComponent, PasswordFieldComponent, AuthShellComponent,
    AuthHeadingComponent, AuthBackComponent, AuthStatusDialogComponent, TermsDialogComponent, OtpStepComponent, PasswordChecklistComponent,
  ],
  templateUrl: './register.component.html',
})
export class RegisterComponent implements OnInit {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);

  readonly classicInput = CLASSIC_INPUT;
  readonly img = AUTH_IMG;
  readonly stepLabels = ['بياناتك', 'التحقق', 'التعارف'] as const;
  readonly passwordRuleText = 'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على رقم ورمز خاص';
  readonly sources: { value: ReferralSource; label: string; icon: string; pct: number }[] = [
    { value: 'facebook', label: 'فيسبوك', icon: AUTH_IMG.sources.facebook, pct: 48 },
    { value: 'instagram', label: 'انستجرام', icon: AUTH_IMG.sources.instagram, pct: 28 },
    { value: 'friend', label: 'ترشيح صديق', icon: AUTH_IMG.sources.friend, pct: 15 },
    { value: 'other', label: 'أخرى', icon: AUTH_IMG.sources.other, pct: 9 },
  ];

  desktop = mediaSignal(DESKTOP_QUERY);
  step = signal<Step>('form');
  stepIndex = computed(() => ({ form: 1, code: 2, survey: 3 })[this.step()]);
  email = signal('');
  resendIn = signal(60);
  loading = signal(false);
  serverError = signal<string | null>(null);
  emailError = signal<string | null>(null);
  providers = signal<AuthProviders>({ local: true, google: false, facebook: false });
  termsOpen = signal(false);
  successOpen = signal(false);
  statusOpen = signal(false);
  statusKind = signal<'error' | 'offline'>('error');
  source = signal<ReferralSource | null>(null);
  sourceError = signal<string | null>(null);
  /** true when the page was opened from login (EMAIL_NOT_VERIFIED): "رجوع" goes back to login. */
  private fromLogin = false;
  private retryFn: () => void = () => undefined;
  private otp = viewChild(OtpStepComponent);

  form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, strongPassword()]],
    terms: [false, Validators.requiredTrue],
  });
  private status = toSignal(this.form.statusChanges.pipe(startWith(this.form.status)));
  /** desktop form: show / hide the password */
  showPassword = signal(false);
  /** live value for the password rules checklist */
  passwordValue = toSignal(this.form.controls.password.valueChanges.pipe(startWith(this.form.controls.password.value)), { initialValue: '' });

  ngOnInit(): void {
    this.auth.providers().subscribe(p => this.providers.set(p));
    const verifyEmail = this.route.snapshot.data['verify'] ? this.route.snapshot.queryParamMap.get('email') : null;
    if (verifyEmail) {
      this.fromLogin = true;
      this.email.set(verifyEmail);
      this.step.set('code');
    } else if (this.route.snapshot.data['verify']) {
      this.router.navigateByUrl('/auth/login', { replaceUrl: true });
    }
    this.form.controls.email.valueChanges.subscribe(() => this.emailError.set(null));
  }

  invalid(name: 'name' | 'email' | 'password' | 'terms'): boolean {
    this.status();
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }
  nameError(): string {
    return this.form.controls.name.hasError('required') ? 'الاسم مطلوب' : 'الاسم قصير جداً';
  }
  emailMessage(): string {
    return this.form.controls.email.hasError('required') ? 'البريد الإلكتروني مطلوب' : 'البريد الإلكتروني غير صحيح';
  }
  passwordMessage(): string {
    return this.form.controls.password.hasError('required') ? 'كلمة المرور مطلوبة' : this.passwordRuleText;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.loading()) return;
    const v = this.form.getRawValue();
    const email = v.email.trim().toLowerCase();
    this.serverError.set(null);
    this.emailError.set(null);
    this.loading.set(true);
    this.auth
      .register({ name: v.name.trim(), email, password: v.password })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: r => {
          this.email.set(r?.email || email);
          this.resendIn.set(r?.resend_in ?? 60);
          this.step.set('code');
        },
        error: (e: AppError) => {
          if (e.code === 'RESEND_COOLDOWN') {
            // unverified account that already has a fresh code
            this.email.set(email);
            this.resendIn.set(Number(e.data?.resend_in) || 60);
            this.step.set('code');
          } else if (e.status === 409) {
            this.emailError.set(e.message);
          } else {
            this.fail(e, () => this.submit());
          }
        },
      });
  }

  /** Passed to the OTP step; verify-email returns tokens and AuthService starts the session. */
  verifyCode = (code: string): Observable<unknown> => this.auth.verifyEmail(this.email(), code);

  onVerified(): void {
    this.step.set('survey');
  }

  backFromCode(): void {
    if (this.fromLogin) this.router.navigateByUrl('/auth/login');
    else this.step.set('form');
  }

  pick(src: ReferralSource): void {
    this.source.set(src);
    this.sourceError.set(null);
  }

  saveSource(): void {
    const src = this.source();
    if (!src) {
      this.sourceError.set('اختر إجابة أو اضغط «تخطي الآن»');
      return;
    }
    if (this.loading()) return;
    this.loading.set(true);
    this.auth
      .setReferralSource(src)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => this.finish(),
        error: (e: AppError) => (isOffline(e) || isUnexpected(e) ? this.fail(e, () => this.saveSource()) : this.finish()),
      });
  }

  /** Survey done or skipped → signup-sec3. */
  finish(): void {
    this.successOpen.set(true);
  }

  retryOtp = (): void => this.otp()?.confirm();

  showStatus(e: AppError, retry: () => void): void {
    this.fail(e, retry);
  }

  private fail(e: AppError, retry: () => void): void {
    if (isOffline(e) || isUnexpected(e)) {
      this.retryFn = retry;
      this.statusKind.set(isOffline(e) ? 'offline' : 'error');
      this.statusOpen.set(true);
    } else {
      this.serverError.set(e.message);
    }
  }

  retry(): void {
    this.statusOpen.set(false);
    this.retryFn();
  }

  go(url: string): void {
    this.successOpen.set(false);
    this.statusOpen.set(false);
    this.router.navigateByUrl(url);
  }

  google(): void {
    window.location.href = this.auth.oauthUrl('google');
  }
}
