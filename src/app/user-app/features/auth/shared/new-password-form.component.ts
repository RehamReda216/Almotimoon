import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ButtonComponent, IconComponent, PASSWORD_RULES, PasswordFieldComponent } from '../../../../libs/ui/design';
import { AuthBackComponent, AuthHeadingComponent } from './auth-ui.components';

export interface PasswordRule {
  key: string;
  label: string;
  test: (v: string) => boolean;
}

/** Kitchen accounts keep their own rule (kitchen.schema.js): 8+ chars, upper + lower case, a digit. */
export const KITCHEN_PASSWORD_RULES: readonly PasswordRule[] = [
  { key: 'length', label: '8 أحرف على الأقل', test: v => v.length >= 8 },
  { key: 'case', label: 'حرف كبير وحرف صغير', test: v => /[a-z]/.test(v) && /[A-Z]/.test(v) },
  { key: 'digit', label: 'رقم واحد على الأقل', test: v => /\d/.test(v) },
];

/**
 * "تعيين كلمة مرور جديدة" (login-5 / login-6, auth-t4/t5, auth-m4/m5): live requirement chips,
 * "كلمتا المرور متطابقتان" hint and the combined error line after a failed submit.
 */
@Component({
  selector: 'app-new-password-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ReactiveFormsModule, PasswordFieldComponent, ButtonComponent, IconComponent, AuthHeadingComponent, AuthBackComponent],
  host: { class: 'block' },
  template: `
    @if (showBack()) { <app-auth-back (back)="back.emit()" /> }
    <app-auth-heading eyebrow="حماية أفضل لحسابك" title="تعيين كلمة مرور جديدة" text="أنشئ كلمة مرور قوية لمساعدتك في حماية حسابك." />
    <form class="flex flex-col gap-[18px]" (ngSubmit)="submit()" novalidate>
      <div>
        <app-password-field [formControl]="password" label="كلمة المرور الجديدة" variant="auth" autocomplete="new-password" />
        <!-- same chips as app-password-checklist, but the rule set is configurable (kitchens use their own rule) -->
        <div class="mt-[7px] flex flex-wrap gap-2" role="list" aria-label="متطلبات كلمة المرور">
          @for (r of checks(); track r.key) {
            <span role="listitem" class="inline-flex items-center gap-1 rounded-full border-[0.67px] px-[9px] py-[5px] text-tiny transition-colors"
              [class]="r.ok ? 'border-[#C8DFD2] bg-primary-50 text-primary-700' : 'border-[#E2E1DA] bg-[#FAF9F5] text-[#999A94]'">
              <app-icon name="check" [size]="14" />{{ r.label }}<span class="sr-only">{{ r.ok ? '(متحقق)' : '(غير متحقق)' }}</span>
            </span>
          }
        </div>
      </div>
      <app-password-field [formControl]="confirm" label="تأكيد كلمة المرور الجديدة" variant="auth" autocomplete="new-password"
        [success]="matches() ? 'كلمتا المرور متطابقتان' : null"
        [error]="mismatch() ? 'كلمتا المرور غير متطابقتين' : null" />
      @if (submitted() && !valid()) {
        <p class="-mt-[5px] text-[12px] leading-[18px] text-danger-text" role="alert">يرجى استكمال متطلبات كلمة المرور والتأكد من تطابقها.</p>
      }
      @if (error()) { <p class="-mt-[5px] text-[12px] leading-[18px] text-danger-text" role="alert">{{ error() }}</p> }
      <button type="submit" appBtn="auth" block [loading]="loading()" class="!min-h-[49px] !gap-3 !rounded-[11px] !text-[16px] !leading-6">
        <app-icon name="chevron-up" [size]="20" />حفظ كلمة المرور الجديدة
      </button>
    </form>
  `,
})
export class NewPasswordFormComponent {
  loading = input(false);
  error = input<string | null>(null);
  showBack = input(true);
  rules = input<readonly PasswordRule[]>(PASSWORD_RULES);
  save = output<string>();
  back = output<void>();

  password = new FormControl('', { nonNullable: true });
  confirm = new FormControl('', { nonNullable: true });
  pw = toSignal(this.password.valueChanges, { initialValue: '' });
  private cf = toSignal(this.confirm.valueChanges, { initialValue: '' });
  submitted = signal(false);

  checks = computed(() => this.rules().map(r => ({ key: r.key, label: r.label, ok: r.test(this.pw()) })));
  strong = computed(() => this.checks().every(r => r.ok));
  matches = computed(() => !!this.cf() && this.cf() === this.pw());
  mismatch = computed(() => !!this.cf() && this.cf() !== this.pw() && (this.submitted() || this.cf().length >= this.pw().length));
  valid = computed(() => this.strong() && this.matches());

  submit(): void {
    this.submitted.set(true);
    if (!this.valid() || this.loading()) return;
    this.save.emit(this.pw());
  }
}
