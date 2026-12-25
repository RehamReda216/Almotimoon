import { DestroyRef, Directive, booleanAttribute, computed, inject, input, signal } from '@angular/core';
import { ControlValueAccessor, NgControl, ValidationErrors, Validators } from '@angular/forms';

/** Arabic messages for the common validators. Override per field with [errorMessages]. */
export const DEFAULT_ERROR_MESSAGES: Record<string, (err: any) => string> = {
  required: () => 'هذا الحقل مطلوب',
  email: () => 'البريد الإلكتروني غير صحيح',
  minlength: e => `يجب ألا يقل عن ${e.requiredLength} أحرف`,
  maxlength: e => `يجب ألا يزيد عن ${e.requiredLength} حرفًا`,
  min: e => `أقل قيمة مسموحة ${e.min}`,
  max: e => `أكبر قيمة مسموحة ${e.max}`,
  pattern: () => 'الصيغة غير صحيحة',
  phone: () => 'رقم الهاتف غير صحيح',
  strongPassword: () => 'يرجى استكمال متطلبات كلمة المرور',
  passwordMismatch: () => 'كلمتا المرور غير متطابقتين',
  otp: () => 'أدخل الرمز المكون من 4 أرقام',
  fileSize: e => `حجم الملف أكبر من ${e.maxMb} ميجابايت`,
};

let nextId = 0;
export const uniqueId = (prefix = 'ds') => `${prefix}-${++nextId}`;

/**
 * Base for design-system form controls. Implements ControlValueAccessor by registering itself on
 * the host NgControl (works with formControlName, [formControl] and ngModel), and exposes the
 * error / success state for the template.
 */
@Directive()
export abstract class DsControlBase<T> implements ControlValueAccessor {
  readonly ngControl = inject(NgControl, { self: true, optional: true });
  private destroyRef = inject(DestroyRef);

  label = input('');
  hint = input('');
  /** Force an error message (otherwise derived from the control's validators once touched). */
  error = input<string | null>(null);
  /** Success hint shown under the field (e.g. "كلمتا المرور متطابقتان"). */
  success = input<string | null>(null);
  errorMessages = input<Record<string, string>>({});
  required = input(false, { transform: booleanAttribute });
  /** Show the red `*` after the label. Off by default: the Figma frames don't draw it. */
  showRequired = input(false, { transform: booleanAttribute });
  /** 'default' = form cards & modals (50px, #F8F6ED, #BEDACC); 'auth' = auth screens (48px, white, #DEDDD7). */
  variant = input<'default' | 'auth'>('default');

  readonly id = uniqueId('field');
  readonly value = signal<T | null>(null);
  readonly isDisabled = signal(false);
  readonly focused = signal(false);
  /** Bumped whenever the parent control changes status, so computed() re-evaluates. */
  protected readonly tick = signal(0);

  protected onChange: (v: T | null) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  constructor() {
    if (this.ngControl) this.ngControl.valueAccessor = this;
    queueMicrotask(() => {
      const ctrl = this.ngControl?.control;
      if (!ctrl) return;
      const sub = ctrl.events.subscribe(() => this.tick.update(n => n + 1));
      this.destroyRef.onDestroy(() => sub.unsubscribe());
      this.tick.update(n => n + 1);
    });
  }

  readonly errorText = computed<string | null>(() => {
    this.tick();
    const forced = this.error();
    if (forced) return forced;
    const ctrl = this.ngControl?.control;
    if (!ctrl || !ctrl.invalid || !(ctrl.touched || ctrl.dirty)) return null;
    return this.messageFor(ctrl.errors);
  });
  readonly hasError = computed(() => !!this.errorText());
  /** The asterisk is shown only when `showRequired` is set and the control is required. */
  readonly showAsterisk = computed(() => this.showRequired() && this.isRequired());
  readonly isRequired = computed(() => {
    this.tick();
    return this.required() || !!this.ngControl?.control?.hasValidator?.(requiredRef);
  });

  protected messageFor(errors: ValidationErrors | null): string | null {
    if (!errors) return null;
    const key = Object.keys(errors)[0];
    const custom = this.errorMessages()[key];
    if (custom) return custom;
    const fn = DEFAULT_ERROR_MESSAGES[key];
    return fn ? fn(errors[key]) : 'قيمة غير صالحة';
  }

  /** Call from templates when the user changes the value. */
  protected setValue(v: T | null): void {
    this.value.set(v);
    this.onChange(v);
  }

  protected markTouched(): void {
    this.focused.set(false);
    this.onTouched();
    this.tick.update(n => n + 1);
  }

  writeValue(v: T | null): void {
    this.value.set(v ?? null);
  }
  registerOnChange(fn: (v: T | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.isDisabled.set(disabled);
  }
}

const requiredRef = Validators.required;

/**
 * Shared Tailwind classes for text-like fields. The wrapper sets `--ds-ph` (placeholder colour) and the inner
 * <input> uses `.ds-ph` (placeholder:text-[color:var(--ds-ph)]): auth #AAA9A3 (login-1/5/6), default #709E87 (feedback-modal).
 */
export function fieldClasses(variant: 'default' | 'auth', state: { error: boolean; success: boolean; disabled: boolean }): string {
  const base =
    variant === 'auth'
      ? 'h-12 rounded-[11px] bg-white border-[0.67px] border-line-auth text-[14px] text-ink [--ds-ph:#AAA9A3]'
      : 'h-[50px] rounded-xl bg-page border-[0.67px] border-line-input text-field text-ink [--ds-ph:#709E87]';
  const st = state.error
    ? '!border-danger focus-within:ring-danger/15'
    : state.success
      ? '!border-[#7FAB92]'
      : 'hover:border-primary-400 focus-within:border-primary-700';
  return [
    'flex w-full items-center gap-2 px-3.5 transition-[border-color,box-shadow] duration-150 focus-within:ring-[3px] focus-within:ring-primary-100',
    base,
    st,
    state.disabled ? 'opacity-60 cursor-not-allowed bg-secondary-100' : '',
  ].join(' ');
}

/** Placeholder classes for the inner <input>/<textarea>, reading the wrapper's --ds-ph. */
export const PLACEHOLDER_CLASS = 'placeholder:text-[color:var(--ds-ph,#AAA9A3)] placeholder:opacity-100';
