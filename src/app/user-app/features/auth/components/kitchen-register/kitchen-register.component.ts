import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { KitchenPortalService } from '../../../../../libs/services/api/kitchen-portal.service';
import { ButtonComponent, IconComponent, PasswordFieldComponent, TextFieldComponent, TextareaFieldComponent, matchFields } from '../../../../../libs/ui/design';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import { AppError } from '../../../../../libs/utils/errors';
import { AuthHeadingComponent, AuthStatusDialogComponent } from '../../shared/auth-ui.components';
import { isOffline, isUnexpected } from '../../shared/auth-utils';
import { AuthShellComponent } from '../auth-shell/auth-shell.component';

/** Kitchen password rule (kitchen.schema.js): 8+ chars with upper + lower case and a digit. */
const KITCHEN_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const PHONE_PATTERN = /^\+?[\d\s-]{7,20}$/;

/** Kitchen / restaurant registration, restyled with the auth flow look (510 card on desktop, full page below). */
@Component({
  selector: 'app-kitchen-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule, RouterLink, ButtonComponent, IconComponent, TextFieldComponent, TextareaFieldComponent, PasswordFieldComponent,
    AuthShellComponent, AuthHeadingComponent, AuthStatusDialogComponent,
  ],
  templateUrl: './kitchen-register.component.html',
})
export class KitchenRegisterComponent {
  private portal = inject(KitchenPortalService);
  private notify = inject(NotifyService);
  private router = inject(Router);
  loading = signal(false);
  serverError = signal<string | null>(null);
  statusOpen = signal(false);
  statusKind = signal<'error' | 'offline'>('error');

  readonly passwordHint = '8 أحرف على الأقل، حرف كبير وصغير ورقم';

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
      password: ['', [Validators.required, Validators.pattern(KITCHEN_PASSWORD)]],
      confirm: ['', Validators.required],
      agree: [false, Validators.requiredTrue],
    },
    { validators: matchFields('password', 'confirm') },
  );

  agreeInvalid(): boolean {
    const c = this.form.controls.agree;
    return c.invalid && c.touched;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.serverError.set('يرجى مراجعة الحقول المطلوبة');
      return;
    }
    if (this.loading()) return;
    const v = this.form.getRawValue();
    const nameEn = v.name_en.trim();
    this.serverError.set(null);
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
