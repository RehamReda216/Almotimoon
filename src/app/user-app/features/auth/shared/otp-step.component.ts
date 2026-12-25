import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, finalize } from 'rxjs';
import { AuthService, OtpPurpose } from '../../../../libs/services/api/auth.service';
import { ButtonComponent, IconComponent, OtpInputComponent, otpCode } from '../../../../libs/ui/design';
import { AppError } from '../../../../libs/utils/errors';
import { AuthBackComponent, AuthHeadingComponent } from './auth-ui.components';
import { formatCountdown, isOffline, isUnexpected, maskEmail } from './auth-utils';

/**
 * "التحقق من البريد الإلكتروني" (login-2/3, signup-2/3, auth-t3, auth-m2/m3).
 * Owns the 4 boxes, the resend countdown (driven by `resend_in` / RESEND_COOLDOWN) and the inline errors
 * (INVALID_CODE + attempts_left, CODE_EXPIRED, TOO_MANY_ATTEMPTS). Network / server failures go to `failed`
 * so the page can show its status dialog; the page calls `confirm()` again to retry.
 */
@Component({
  selector: 'app-otp-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ReactiveFormsModule, OtpInputComponent, ButtonComponent, IconComponent, AuthHeadingComponent, AuthBackComponent],
  host: { class: 'block' },
  template: `
    <app-auth-back (back)="back.emit()" />
    <app-auth-heading badge="mail" eyebrow="خطوة واحدة فقط" title="التحقق من البريد الإلكتروني" align="center"
      text="تم إرسال رمز التحقق المكون من 4 أرقام إلى بريدك الإلكتروني">
      <p class="font-[Poppins,Tajawal] text-[12px] font-medium leading-[21px] text-primary-700" dir="ltr">{{ masked() }}</p>
    </app-auth-heading>

    <form (ngSubmit)="confirm()" novalidate>
      <div class="pb-[22px] pt-1">
        <app-otp-input [formControl]="code" autofocus label="رمز التحقق" [error]="error()" (completed)="confirm()" />
      </div>

      <div class="flex flex-col items-center pb-[25px] text-[12px] leading-[18px]" aria-live="polite">
        @if (remaining() > 0) {
          <p class="text-[#85867F]">إعادة الإرسال بعد <span class="font-medium text-primary-700" dir="ltr">{{ countdown() }}</span></p>
        }
        <button type="button" class="mt-[5px] font-medium transition disabled:cursor-not-allowed"
          [class]="remaining() > 0 || resending() ? 'text-[#B5B5AE]' : 'text-primary-700 underline-offset-2 hover:underline'"
          [disabled]="remaining() > 0 || resending()" (click)="resend()">
          {{ resending() ? 'جاري الإرسال...' : 'إعادة إرسال الرمز' }}
        </button>
      </div>

      <button type="submit" appBtn="auth" block [loading]="loading()" class="!min-h-[49px] !gap-3 !rounded-[11px] !text-[16px] !leading-6">
        <app-icon name="arrow-right" [size]="20" />تأكيد الرمز
      </button>
      <p class="flex items-center justify-center gap-1.5 pt-[17px] text-[11px] leading-4 text-[#8A8A84]">
        <app-icon name="shield-lock" [size]="15" />نحافظ على خصوصية معلوماتك ولا نشاركها مع أي جهة.
      </p>
    </form>
  `,
})
export class OtpStepComponent implements OnInit {
  private auth = inject(AuthService);

  email = input.required<string>();
  purpose = input<OtpPurpose>('verify');
  /** Seconds before the first resend is allowed (from register / forgot-password / login). */
  resendIn = input(60);
  /** Calls the API with the code (verifyEmail / verifyResetCode). */
  verify = input.required<(code: string) => Observable<unknown>>();

  verified = output<unknown>();
  failed = output<AppError>();
  back = output<void>();

  code = new FormControl('', { nonNullable: true, validators: [Validators.required, otpCode(4)] });
  loading = signal(false);
  resending = signal(false);
  error = signal<string | null>(null);
  remaining = signal(0);
  masked = computed(() => maskEmail(this.email()));
  countdown = computed(() => formatCountdown(this.remaining()));

  private timer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopTimer());
  }

  ngOnInit(): void {
    this.startTimer(this.resendIn());
  }

  confirm(): void {
    if (this.loading()) return;
    if (this.code.invalid) {
      this.code.markAsTouched();
      this.error.set('أدخل الرمز المكون من 4 أرقام');
      return;
    }
    this.error.set(null);
    this.loading.set(true);
    this.verify()(this.code.value)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: res => this.verified.emit(res),
        error: (e: AppError) => {
          if (isOffline(e) || isUnexpected(e)) {
            this.failed.emit(e);
            return;
          }
          this.code.setValue('');
          if (e.code === 'CODE_EXPIRED' || e.code === 'TOO_MANY_ATTEMPTS') this.startTimer(0);
          this.error.set(e.message);
        },
      });
  }

  resend(): void {
    if (this.remaining() > 0 || this.resending()) return;
    this.resending.set(true);
    this.auth
      .resendOtp(this.email(), this.purpose())
      .pipe(finalize(() => this.resending.set(false)))
      .subscribe({
        next: r => {
          this.error.set(null);
          this.code.setValue('');
          this.startTimer(r?.resend_in ?? 60);
        },
        error: (e: AppError) => {
          if (e.code === 'RESEND_COOLDOWN') {
            this.startTimer(Number(e.data?.resend_in) || 60);
            return;
          }
          if (isOffline(e) || isUnexpected(e)) {
            this.failed.emit(e);
            return;
          }
          this.error.set(e.message);
        },
      });
  }

  private startTimer(seconds: number): void {
    this.stopTimer();
    this.remaining.set(Math.max(0, Math.ceil(seconds)));
    if (this.remaining() <= 0) return;
    const end = Date.now() + this.remaining() * 1000;
    this.timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      this.remaining.set(left);
      if (left <= 0) this.stopTimer();
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}
