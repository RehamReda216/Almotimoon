import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../../libs/services/api/auth.service';
import { KitchenPortalService } from '../../../../../libs/services/api/kitchen-portal.service';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import { AUTH_INPUT, AuthShellComponent } from '../auth-shell/auth-shell.component';
import { PASSWORD_PATTERN } from '../register/register.component';

function matchPasswords(group: AbstractControl): ValidationErrors | null {
  return group.get('password')?.value === group.get('confirm')?.value ? null : { mismatch: true };
}

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent],
  template: `
    <app-auth-shell heading="تعيين كلمة مرور جديدة">
      @if (!token) {
        <p class="rounded-2xl bg-red-50 border border-red-200 p-4 text-red-700">الرابط غير صالح. اطلب رابطاً جديداً.</p>
        <a routerLink="/auth/forgot-password" [queryParams]="isKitchen ? { type: 'kitchen' } : {}" class="block mt-4 text-center font-bold hover:underline">طلب رابط جديد</a>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label for="password" class="block mb-2 text-sm font-medium">كلمة المرور الجديدة</label>
          <input id="password" type="password" formControlName="password" [class]="inputClass" autocomplete="new-password" />
          @if (form.controls.password.touched && form.controls.password.invalid) {
            <p class="mt-2 text-xs text-red-600">8 أحرف على الأقل وتحتوي على حرف إنجليزي كبير وحرف صغير ورقم</p>
          }
          <label for="confirm" class="block mt-5 mb-2 text-sm font-medium">تأكيد كلمة المرور</label>
          <input id="confirm" type="password" formControlName="confirm" [class]="inputClass" autocomplete="new-password" />
          @if (form.controls.confirm.touched && form.hasError('mismatch')) {
            <p class="mt-2 text-xs text-red-600">كلمتا المرور غير متطابقتين</p>
          }
          <button type="submit" [disabled]="loading()" class="mt-6 w-full rounded-[10px] bg-primary-800 py-2.5 text-white disabled:opacity-60">
            {{ loading() ? 'جاري الحفظ...' : 'حفظ كلمة المرور' }}
          </button>
        </form>
      }
    </app-auth-shell>`,
})
export class ResetPasswordComponent {
  private auth = inject(AuthService);
  private portal = inject(KitchenPortalService);
  private notify = inject(NotifyService);
  private router = inject(Router);
  inputClass = AUTH_INPUT;
  loading = signal(false);
  private params = inject(ActivatedRoute).snapshot.queryParamMap;
  token = this.params.get('token') ?? '';
  isKitchen = this.params.get('type') === 'kitchen';

  form = inject(FormBuilder).nonNullable.group(
    {
      password: ['', [Validators.required, Validators.pattern(PASSWORD_PATTERN)]],
      confirm: ['', Validators.required],
    },
    { validators: matchPasswords },
  );

  submit(): void {
    if (this.form.invalid) return this.form.markAllAsTouched();
    this.loading.set(true);
    const password = this.form.getRawValue().password;
    (this.isKitchen ? this.portal.resetPassword(this.token, password) : this.auth.resetPassword(this.token, password))
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => {
          this.notify.success('تم تغيير كلمة المرور، يمكنك تسجيل الدخول الآن');
          this.router.navigateByUrl(this.isKitchen ? '/auth/kitchen/login' : '/auth/login');
        },
        error: err => this.notify.error(err),
      });
  }
}
