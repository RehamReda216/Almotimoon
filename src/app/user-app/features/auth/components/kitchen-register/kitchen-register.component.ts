import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { KitchenPortalService } from '../../../../../libs/services/api/kitchen-portal.service';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import { AUTH_INPUT, AuthShellComponent } from '../auth-shell/auth-shell.component';
import { PASSWORD_PATTERN, PHONE_PATTERN } from '../register/register.component';

function matchPasswords(group: AbstractControl): ValidationErrors | null {
  return group.get('password')?.value === group.get('confirm')?.value ? null : { mismatch: true };
}

@Component({
  selector: 'app-kitchen-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent],
  templateUrl: './kitchen-register.component.html',
})
export class KitchenRegisterComponent {
  private portal = inject(KitchenPortalService);
  private notify = inject(NotifyService);
  private router = inject(Router);
  inputClass = AUTH_INPUT;
  loading = signal(false);

  form = inject(FormBuilder).nonNullable.group(
    {
      name_ar: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      name_en: ['', [Validators.maxLength(100)]],
      description_ar: ['', [Validators.maxLength(2000)]],
      manager_name: ['', [Validators.maxLength(100)]],
      phone_number: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
      email: ['', [Validators.required, Validators.email]],
      city: ['', [Validators.required, Validators.maxLength(100)]],
      address: ['', [Validators.required, Validators.maxLength(300)]],
      country: ['مصر'],
      password: ['', [Validators.required, Validators.pattern(PASSWORD_PATTERN)]],
      confirm: ['', Validators.required],
      agree: [false, Validators.requiredTrue],
    },
    { validators: matchPasswords },
  );

  invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.touched && c.invalid;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notify.error('يرجى مراجعة الحقول المطلوبة');
      return;
    }
    const v = this.form.getRawValue();
    const nameEn = v.name_en.trim();
    this.loading.set(true);
    this.portal
      .register({
        name_ar: v.name_ar.trim(),
        // the API requires an English name too; fall back to the Arabic one
        name_en: nameEn.length >= 2 ? nameEn : v.name_ar.trim(),
        description_ar: v.description_ar.trim(),
        manager_name: v.manager_name.trim(),
        phone_number: v.phone_number.trim(),
        email: v.email.trim().toLowerCase(),
        password: v.password,
        location: { city: v.city.trim(), address: v.address.trim(), country: v.country.trim() || 'مصر' },
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => {
          this.notify.success('تم استلام طلب التسجيل، سيتم تفعيل المطبخ بعد مراجعة الإدارة');
          this.router.navigateByUrl('/kitchen');
        },
        error: err => this.notify.error(err),
      });
  }
}
