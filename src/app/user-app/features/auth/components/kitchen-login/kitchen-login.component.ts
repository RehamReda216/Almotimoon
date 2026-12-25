import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { KitchenPortalService } from '../../../../../libs/services/api/kitchen-portal.service';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import { AUTH_INPUT, AuthShellComponent } from '../auth-shell/auth-shell.component';

@Component({
  selector: 'app-kitchen-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent],
  template: `
    <app-auth-shell heading="دخول المطاعم والمطابخ" subheading="أدر وجباتك واستقبل طلبات المتطوعين من لوحة التحكم.">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <label for="email" class="block mb-2 text-sm font-medium">البريد الإلكتروني</label>
        <input id="email" type="email" formControlName="email" [class]="inputClass" autocomplete="email" />
        @if (form.controls.email.touched && form.controls.email.invalid) {
          <p class="mt-2 text-xs text-red-600">أدخل بريداً إلكترونياً صحيحاً</p>
        }
        <label for="password" class="block mt-5 mb-2 text-sm font-medium">كلمة المرور</label>
        <input id="password" type="password" formControlName="password" [class]="inputClass" autocomplete="current-password" />
        @if (form.controls.password.touched && form.controls.password.invalid) {
          <p class="mt-2 text-xs text-red-600">كلمة المرور مطلوبة</p>
        }
        <button type="submit" [disabled]="loading()" class="mt-6 w-full rounded-[10px] bg-primary-800 py-2.5 text-white disabled:opacity-60">
          {{ loading() ? 'جاري الدخول...' : 'دخول' }}
        </button>
      </form>
      <p class="mt-6 text-center text-sm">
        مطبخك غير مسجل؟ <a routerLink="/auth/kitchen/register" class="font-bold hover:underline">سجّل الآن</a>
      </p>
      <p class="mt-2 text-center text-sm">
        متطوع؟ <a routerLink="/auth/login" class="font-bold hover:underline">دخول المتطوعين</a>
      </p>
      <a routerLink="/auth/forgot-password" [queryParams]="{ type: 'kitchen' }" class="block mt-4 text-center text-sm hover:underline">نسيت كلمة المرور؟</a>
    </app-auth-shell>`,
})
export class KitchenLoginComponent {
  private portal = inject(KitchenPortalService);
  private notify = inject(NotifyService);
  private router = inject(Router);
  inputClass = AUTH_INPUT;
  loading = signal(false);
  form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  submit(): void {
    if (this.form.invalid) return this.form.markAllAsTouched();
    this.loading.set(true);
    const { email, password } = this.form.getRawValue();
    this.portal
      .login(email.trim(), password)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: kitchen => {
          this.notify.success(`أهلاً ${kitchen.name_ar || kitchen.name_en || ''}`);
          this.router.navigateByUrl('/kitchen');
        },
        error: err => this.notify.error(err),
      });
  }
}
