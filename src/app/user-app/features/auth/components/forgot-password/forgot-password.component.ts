import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../../libs/services/api/auth.service';
import { KitchenPortalService } from '../../../../../libs/services/api/kitchen-portal.service';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import { AUTH_INPUT, AuthShellComponent } from '../auth-shell/auth-shell.component';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent],
  template: `
    <app-auth-shell [heading]="isKitchen ? 'نسيت كلمة مرور المطبخ؟' : 'نسيت كلمة المرور؟'" subheading="أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة المرور.">
      @if (sent()) {
        <div class="rounded-2xl bg-primary-50 border border-primary-200 p-5 text-center">
          <i class="fas fa-envelope-open-text text-4xl text-primary-600 mb-3"></i>
          <p class="font-bold mb-2">تحقق من بريدك الإلكتروني</p>
          <p class="text-sm">إذا كان هناك حساب مسجل بهذا البريد فستصلك رسالة خلال دقائق. الرابط صالح لمدة ساعة.</p>
        </div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label for="email" class="block mb-2 text-sm font-medium">البريد الإلكتروني</label>
          <input id="email" type="email" formControlName="email" [class]="inputClass" placeholder="example@mail.com" autocomplete="email" />
          @if (form.controls.email.touched && form.controls.email.invalid) {
            <p class="mt-2 text-xs text-red-600">أدخل بريداً إلكترونياً صحيحاً</p>
          }
          <button type="submit" [disabled]="loading()" class="mt-6 w-full rounded-[10px] bg-primary-800 py-2.5 text-white disabled:opacity-60">
            {{ loading() ? 'جاري الإرسال...' : 'إرسال رابط إعادة التعيين' }}
          </button>
        </form>
      }
      <a [routerLink]="isKitchen ? '/auth/kitchen/login' : '/auth/login'" class="block mt-6 text-center hover:underline"><i class="fas fa-arrow-right ms-1"></i> العودة لتسجيل الدخول</a>
    </app-auth-shell>`,
})
export class ForgotPasswordComponent {
  private auth = inject(AuthService);
  private portal = inject(KitchenPortalService);
  isKitchen = inject(ActivatedRoute).snapshot.queryParamMap.get('type') === 'kitchen';
  private notify = inject(NotifyService);
  inputClass = AUTH_INPUT;
  loading = signal(false);
  sent = signal(false);
  form = inject(FormBuilder).nonNullable.group({ email: ['', [Validators.required, Validators.email]] });

  submit(): void {
    if (this.form.invalid) return this.form.markAllAsTouched();
    this.loading.set(true);
    const email = this.form.getRawValue().email.trim();
    (this.isKitchen ? this.portal.forgotPassword(email) : this.auth.forgotPassword(email))
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({ next: () => this.sent.set(true), error: err => this.notify.error(err) });
  }
}
