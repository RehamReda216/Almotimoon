import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Password rules from the API contract: ≥ 8 chars, ≥ 1 digit, ≥ 1 special char (login-6 chips). */
export const PASSWORD_RULES = [
  { key: 'length', label: '8 أحرف على الأقل', test: (v: string) => v.length >= 8 },
  { key: 'digit', label: 'رقم واحد على الأقل', test: (v: string) => /\d/.test(v) },
  { key: 'special', label: 'رمز خاص واحد', test: (v: string) => /[^A-Za-z0-9\u0600-\u06FF\s]/.test(v) },
] as const;

export function strongPassword(): ValidatorFn {
  return (c: AbstractControl): ValidationErrors | null => {
    const v = String(c.value ?? '');
    if (!v) return null; // combine with Validators.required
    const failed = PASSWORD_RULES.filter(r => !r.test(v)).map(r => r.key);
    return failed.length ? { strongPassword: { failed } } : null;
  };
}

/** Group validator: sets {passwordMismatch} on the confirm control when the two differ. */
export function matchFields(field: string, confirm: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(field);
    const b = group.get(confirm);
    if (!a || !b) return null;
    const mismatch = !!b.value && a.value !== b.value;
    const others = { ...(b.errors ?? {}) };
    delete others['passwordMismatch'];
    if (mismatch) b.setErrors({ ...others, passwordMismatch: true });
    else b.setErrors(Object.keys(others).length ? others : null);
    return mismatch ? { passwordMismatch: true } : null;
  };
}

/** Egyptian mobile number: 01xxxxxxxxx (11 digits) or +201xxxxxxxxx. */
export function egyptianPhone(): ValidatorFn {
  return (c: AbstractControl): ValidationErrors | null => {
    const v = String(c.value ?? '').replace(/[\s-]/g, '');
    if (!v) return null;
    return /^(\+?20|0)?1[0125]\d{8}$/.test(v) ? null : { phone: true };
  };
}

/** Exactly `length` digits (OTP). */
export function otpCode(length = 4): ValidatorFn {
  return (c: AbstractControl): ValidationErrors | null => {
    const v = String(c.value ?? '');
    return new RegExp(`^\\d{${length}}$`).test(v) ? null : { otp: true };
  };
}
