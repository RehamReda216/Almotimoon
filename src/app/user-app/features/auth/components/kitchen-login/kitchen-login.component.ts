import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { KitchenPortalService } from '../../../../../libs/services/api/kitchen-portal.service';
import { ButtonComponent, IconComponent } from '../../../../../libs/ui/design';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import { AppError } from '../../../../../libs/utils/errors';
import { AuthStatusDialogComponent } from '../../shared/auth-ui.components';
import { isOffline, isUnexpected } from '../../shared/auth-utils';
import { AuthShellComponent } from '../auth-shell/auth-shell.component';
import { CLASSIC_INPUT } from '../login/login.component';

/** Kitchen / restaurant sign in, in the same classic card as the volunteer login (login-4). */
@Component({
  selector: 'app-kitchen-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, ButtonComponent, IconComponent, AuthShellComponent, AuthStatusDialogComponent],
  template: `
    <app-auth-shell look="classic">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="flex flex-col gap-4 px-1 py-5 lg:py-0">
        <div>
          <h1 class="text-center text-[24px] font-bold leading-[29px] text-primary-700 sm:text-start lg:text-[32px] lg:font-medium lg:leading-[38px]">دخول المطاعم والمطابخ</h1>
          <p class="mt-4 text-center text-[15px] font-medium leading-[22px] text-primary-700 sm:text-start lg:text-[16px] lg:leading-[27px]">أدر وجباتك واستقبل طلبات المتطوعين من لوحة التحكم.</p>
        </div>
        <div class="flex flex-col px-1">
          <label for="k-email" class="text-[14px] font-medium leading-[17px] text-primary-700">البريد الإلكتروني</label>
          <input id="k-email" type="email" formControlName="email" autocomplete="email" placeholder="أدخل بريد المطبخ" [class]="inputClass"
            [class.!border-danger]="invalid('email')" [attr.aria-invalid]="invalid('email') || null" />
          @if (invalid('email')) { <p class="mt-1 text-[11px] text-danger-text" role="alert">أدخل بريداً إلكترونياً صحيحاً</p> }
        </div>
        <div class="flex flex-col px-1">
          <div class="flex items-end justify-between gap-2">
            <label for="k-password" class="text-[14px] font-medium leading-[17px] text-primary-700">كلمة المرور</label>
            <a routerLink="/auth/forgot-password" [queryParams]="{ type: 'kitchen' }" class="text-[10px] font-medium leading-[17px] text-ink hover:underline">نسيت كلمة المرور</a>
          </div>
          <div class="relative">
            <input id="k-password" [type]="shown() ? 'text' : 'password'" formControlName="password" autocomplete="current-password" placeholder="**************"
              [class]="inputClass + ' !pe-9'" [class.!border-danger]="invalid('password')" [attr.aria-invalid]="invalid('password') || null" />
            <button type="button" class="absolute end-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center text-primary-500 hover:text-primary-700"
              [attr.aria-label]="shown() ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'" [attr.aria-pressed]="shown()" (click)="shown.set(!shown())">
              @if (shown()) { <app-icon name="eye-slash" [size]="14" /> } @else { <app-icon name="eye" [size]="22" /> }
            </button>
          </div>
          @if (invalid('password')) { <p class="mt-1 text-[11px] text-danger-text" role="alert">كلمة المرور مطلوبة</p> }
        </div>
        @if (serverError()) {
          <p class="rounded-[10px] border-[0.67px] border-[#F1D7D2] bg-[#FAECE9] px-3 py-2 text-[12px] leading-[18px] text-danger-text" role="alert">{{ serverError() }}</p>
        }
        <button appBtn type="submit" size="md" block [loading]="loading()" class="!text-page">دخول</button>
        <div class="flex flex-col items-center gap-2 text-[14px] font-medium leading-[20px] text-primary-700">
          <p class="flex gap-2"><span class="text-[#777870]">مطبخك غير مسجل؟</span><a routerLink="/auth/kitchen/register" class="hover:underline">سجّل الآن</a></p>
          <p class="flex gap-2 text-[12px]"><span class="text-[#777870]">متطوع؟</span><a routerLink="/auth/login" class="hover:underline">دخول المتطوعين</a></p>
        </div>
      </form>
    </app-auth-shell>

    <app-auth-status-dialog [(open)]="statusOpen" [kind]="statusKind()"
      [title]="statusKind() === 'offline' ? 'لا يوجد اتصال بالإنترنت' : 'عذراً، حدث خطأ'"
      [message]="statusKind() === 'offline' ? 'يرجى التحقق من اتصال الشبكة لديك والمحاولة مرة أخرى.' : 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.'"
      actionText="إعادة المحاولة" (action)="retry()" (secondary)="home()" />
  `,
})
export class KitchenLoginComponent {
  private portal = inject(KitchenPortalService);
  private notify = inject(NotifyService);
  private router = inject(Router);
  readonly inputClass = CLASSIC_INPUT;
  loading = signal(false);
  shown = signal(false);
  serverError = signal<string | null>(null);
  statusOpen = signal(false);
  statusKind = signal<'error' | 'offline'>('error');
  form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  invalid(name: 'email' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  submit(): void {
    if (this.form.invalid) return this.form.markAllAsTouched();
    if (this.loading()) return;
    this.serverError.set(null);
    this.loading.set(true);
    const { email, password } = this.form.getRawValue();
    this.portal
      .login(email.trim().toLowerCase(), password)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: kitchen => {
          this.notify.success(`أهلاً ${kitchen.name_ar || kitchen.name_en || ''}`);
          this.router.navigateByUrl('/kitchen');
        },
        error: (e: AppError) => {
          if (isOffline(e) || isUnexpected(e)) {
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

  home(): void {
    this.statusOpen.set(false);
    this.router.navigateByUrl('/home');
  }
}
