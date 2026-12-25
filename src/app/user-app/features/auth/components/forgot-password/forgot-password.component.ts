import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, finalize, tap } from 'rxjs';
import { AuthService } from '../../../../../libs/services/api/auth.service';
import { KitchenPortalService } from '../../../../../libs/services/api/kitchen-portal.service';
import { ButtonComponent, IconComponent, TextFieldComponent } from '../../../../../libs/ui/design';
import { AppError } from '../../../../../libs/utils/errors';
import { AuthHeadingComponent, AuthStatusDialogComponent } from '../../shared/auth-ui.components';
import { isOffline, isUnexpected } from '../../shared/auth-utils';
import { NewPasswordFormComponent } from '../../shared/new-password-form.component';
import { OtpStepComponent } from '../../shared/otp-step.component';
import { AuthShellComponent } from '../auth-shell/auth-shell.component';

type Step = 'email' | 'code' | 'password';

/**
 * Password recovery: login-1 (email) → login-2/3 (4-digit code) → login-5/6 (new password) → login-section (done).
 * Tablet auth-t2…t5, mobile auth-m1…m5. Kitchens (?type=kitchen) keep the e-mailed link flow.
 */
@Component({
  selector: 'app-forgot-password',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule, ReactiveFormsModule, RouterLink, ButtonComponent, IconComponent, TextFieldComponent, AuthShellComponent, AuthHeadingComponent,
    AuthStatusDialogComponent, OtpStepComponent, NewPasswordFormComponent,
  ],
  template: `
    <app-auth-shell look="flow" [steps]="isKitchen ? [] : stepLabels" [step]="stepIndex()" [align]="step() === 'code' ? 'top' : 'center'">
      @switch (step()) {
        @case ('email') {
          <div class="mx-auto w-full lg:max-w-[500px]">
            <app-auth-heading badge="lock" eyebrow="الوصول الآمن إلى حسابك" align="center-lg"
              [title]="isKitchen ? 'استعادة كلمة مرور المطبخ' : 'استعادة كلمة المرور'"
              [text]="isKitchen ? 'أدخل بريد المطبخ وسنرسل لك رابطاً لإعادة تعيين كلمة المرور.' : 'أدخل بريدك الإلكتروني وسيتم إرسال رمز التحقق لإعادة تعيين كلمة المرور.'" />
            @if (linkSent()) {
              <div class="rounded-[13px] border-[0.67px] border-[#C8DFD2] bg-primary-50 p-4 text-center text-[13px] leading-6 text-primary-700" role="status">
                <p class="font-bold">تحقق من بريدك الإلكتروني</p>
                <p>إذا كان هناك حساب مسجل بهذا البريد فستصلك رسالة خلال دقائق. الرابط صالح لمدة ساعة.</p>
              </div>
            } @else {
              <form class="flex flex-col gap-[22px]" (ngSubmit)="sendCode()" novalidate>
                <app-text-field [formControl]="email" type="email" variant="auth" icon="envelope" label="البريد الإلكتروني"
                  placeholder="name@example.com" autocomplete="email" [error]="emailError()"
                  [errorMessages]="{ required: 'البريد الإلكتروني مطلوب', email: 'البريد الإلكتروني غير صحيح' }" />
                <button type="submit" appBtn="auth" block [loading]="loading()" class="!min-h-[49px] !gap-3 !rounded-[11px] !text-[16px] !leading-6">
                  <app-icon name="arrow-right" [size]="20" />{{ isKitchen ? 'إرسال رابط إعادة التعيين' : 'إرسال رمز التحقق' }}
                </button>
              </form>
            }
            <div class="flex justify-center pt-6">
              <a [routerLink]="isKitchen ? '/auth/kitchen/login' : '/auth/login'"
                class="inline-flex items-center gap-1.5 text-[13px] font-medium leading-5 text-primary-600 hover:underline">
                <app-icon name="arrow-right" [size]="17" />العودة لتسجيل الدخول
              </a>
            </div>
          </div>
        }
        @case ('code') {
          <app-otp-step [email]="sentTo()" purpose="reset" [resendIn]="resendIn()" [verify]="verifyCode"
            (verified)="step.set('password')" (failed)="showStatus($event, retryOtp)" (back)="step.set('email')" />
        }
        @case ('password') {
          <div class="mx-auto w-full lg:max-w-[500px]">
            <app-new-password-form [loading]="loading()" [error]="passwordError()" (save)="save($event)" (back)="step.set('code')" />
          </div>
        }
      }
    </app-auth-shell>

    <!-- login-section -->
    <app-auth-status-dialog [open]="doneOpen()" kind="success" title="تم تحديث كلمة المرور"
      message="يمكنك الآن تسجيل الدخول إلى حسابك باستخدام كلمة المرور الجديدة." actionText="العودة لتسجيل الدخول"
      (action)="go('/auth/login')" (secondary)="go('/home')" (openChange)="!$event && go('/auth/login')" />

    <!-- signup-sec1 / signup-sec2 -->
    <app-auth-status-dialog [(open)]="statusOpen" [kind]="statusKind()"
      [title]="statusKind() === 'offline' ? 'لا يوجد اتصال بالإنترنت' : 'عذراً، حدث خطأ'"
      [message]="statusKind() === 'offline' ? 'يرجى التحقق من اتصال الشبكة لديك والمحاولة مرة أخرى.' : 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.'"
      actionText="إعادة المحاولة" (action)="retry()" (secondary)="go('/home')" />
  `,
})
export class ForgotPasswordComponent {
  private auth = inject(AuthService);
  private portal = inject(KitchenPortalService);
  private router = inject(Router);
  private params = inject(ActivatedRoute).snapshot.queryParamMap;

  readonly isKitchen = this.params.get('type') === 'kitchen';
  readonly stepLabels = ['البريد', 'التحقق', 'كلمة المرور'] as const;

  step = signal<Step>('email');
  stepIndex = () => ({ email: 1, code: 2, password: 3 })[this.step()];
  email = new FormControl(this.params.get('email') ?? '', { nonNullable: true, validators: [Validators.required, Validators.email] });
  sentTo = signal('');
  resendIn = signal(60);
  loading = signal(false);
  linkSent = signal(false);
  emailError = signal<string | null>(null);
  passwordError = signal<string | null>(null);
  doneOpen = signal(false);
  statusOpen = signal(false);
  statusKind = signal<'error' | 'offline'>('error');
  private resetToken = '';
  private retryFn: () => void = () => undefined;

  /** Passed to the OTP step: stores the single-use reset token. */
  verifyCode = (code: string): Observable<unknown> =>
    this.auth.verifyResetCode(this.sentTo(), code).pipe(tap(r => (this.resetToken = r.reset_token)));

  sendCode(): void {
    if (this.email.invalid) {
      this.email.markAsTouched();
      return;
    }
    if (this.loading()) return;
    const email = this.email.value.trim().toLowerCase();
    this.emailError.set(null);
    this.loading.set(true);
    if (this.isKitchen) {
      this.portal
        .forgotPassword(email)
        .pipe(finalize(() => this.loading.set(false)))
        .subscribe({ next: () => this.linkSent.set(true), error: (e: AppError) => this.fail(e, () => this.sendCode()) });
      return;
    }
    this.auth
      .forgotPassword(email)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: r => {
          this.sentTo.set(email);
          this.resendIn.set(r?.resend_in ?? 60);
          this.step.set('code');
        },
        error: (e: AppError) => {
          if (e.code === 'RESEND_COOLDOWN') {
            // a code was sent less than a minute ago: go on with it
            this.sentTo.set(email);
            this.resendIn.set(Number(e.data?.resend_in) || 60);
            this.step.set('code');
            return;
          }
          this.fail(e, () => this.sendCode());
        },
      });
  }

  save(password: string): void {
    if (this.loading()) return;
    this.passwordError.set(null);
    this.loading.set(true);
    this.auth
      .resetPassword(this.resetToken, password)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => this.doneOpen.set(true),
        error: (e: AppError) => {
          if (e.code === 'INVALID_RESET_TOKEN') {
            this.passwordError.set(e.message);
            return;
          }
          this.fail(e, () => this.save(password), msg => this.passwordError.set(msg));
        },
      });
  }

  private otp = viewChild(OtpStepComponent);
  retryOtp = (): void => this.otp()?.confirm();

  showStatus(e: AppError, retry: () => void): void {
    this.fail(e, retry);
  }

  private fail(e: AppError, retry: () => void, inline: (msg: string) => void = msg => this.emailError.set(msg)): void {
    if (isOffline(e) || isUnexpected(e)) {
      this.retryFn = retry;
      this.statusKind.set(isOffline(e) ? 'offline' : 'error');
      this.statusOpen.set(true);
    } else {
      inline(e.message);
    }
  }

  retry(): void {
    this.statusOpen.set(false);
    this.retryFn();
  }

  go(url: string): void {
    this.doneOpen.set(false);
    this.statusOpen.set(false);
    this.router.navigateByUrl(url);
  }
}
