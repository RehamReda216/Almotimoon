import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, input, output, viewChildren } from '@angular/core';
import { DsControlBase } from './control-base';

/**
 * 4-digit OTP boxes (signup-2 / signup-3). The boxes are laid out left-to-right so the code reads like
 * a number even on the RTL page; typing auto-advances, Backspace goes back, pasting fills all boxes,
 * Arabic-Indic digits (٠-٩) are normalised. Value is a string ("4356").
 *   <app-otp-input formControlName="code" (completed)="verify($event)" />
 */
@Component({
  selector: 'app-otp-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div dir="ltr" class="flex justify-center gap-4" role="group" [attr.aria-label]="label() || 'رمز التحقق'">
      @for (d of digits(); track $index; let i = $index) {
        <input #box type="text" inputmode="numeric" maxlength="1" [attr.autocomplete]="i === 0 ? 'one-time-code' : 'off'"
          [attr.aria-label]="'الرقم ' + (i + 1)" [value]="d" [disabled]="isDisabled()"
          (input)="onInput($event, i)" (keydown)="onKey($event, i)" (paste)="onPaste($event, i)"
          (focus)="select($event)" (blur)="markTouched()"
          class="h-[70px] w-[66px] rounded-[13px] border-[0.67px] bg-white p-0 text-center text-[26px] font-medium text-ink caret-primary-600 transition
            focus:border-primary-600 focus:outline-none focus:ring-[3px] focus:ring-primary-100 max-sm:h-[60px] max-sm:w-[56px]"
          [class]="hasError() ? '!border-danger' : d ? 'border-primary-300' : 'border-[#D9D9D3]'" />
      }
    </div>
    @if (errorText()) { <p class="mt-2 text-center text-[12px] text-danger-text" role="alert">{{ errorText() }}</p> }
  `,
})
export class OtpInputComponent extends DsControlBase<string> {
  length = input(4);
  autofocus = input(false, { transform: booleanAttribute });
  completed = output<string>();
  private boxes = viewChildren<ElementRef<HTMLInputElement>>('box');

  digits = computed(() => {
    const v = (this.value() ?? '').split('');
    return Array.from({ length: this.length() }, (_, i) => v[i] ?? '');
  });

  constructor() {
    super();
    queueMicrotask(() => this.autofocus() && this.focus(0));
  }

  focus(i: number): void {
    this.boxes()[i]?.nativeElement.focus();
  }

  private normalise(s: string): string {
    return s.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/\D/g, '');
  }

  private commit(arr: string[]): void {
    const code = arr.join('').slice(0, this.length());
    this.setValue(code);
    if (code.length === this.length() && arr.every(Boolean)) this.completed.emit(code);
  }

  onInput(e: Event, i: number): void {
    const el = e.target as HTMLInputElement;
    const clean = this.normalise(el.value);
    const arr = [...this.digits()];
    if (clean.length > 1) {
      // autofill / IME may insert several digits at once
      clean.split('').forEach((c, k) => i + k < arr.length && (arr[i + k] = c));
      this.commit(arr);
      this.focus(Math.min(i + clean.length, this.length() - 1));
      return;
    }
    arr[i] = clean;
    el.value = clean;
    this.commit(arr);
    if (clean && i < this.length() - 1) this.focus(i + 1);
  }

  onKey(e: KeyboardEvent, i: number): void {
    const arr = [...this.digits()];
    if (e.key === 'Backspace' && !arr[i] && i > 0) {
      e.preventDefault();
      arr[i - 1] = '';
      this.commit(arr);
      this.focus(i - 1);
    } else if (e.key === 'ArrowLeft' && i > 0) {
      e.preventDefault();
      this.focus(i - 1);
    } else if (e.key === 'ArrowRight' && i < this.length() - 1) {
      e.preventDefault();
      this.focus(i + 1);
    }
  }

  onPaste(e: ClipboardEvent, i: number): void {
    const text = this.normalise(e.clipboardData?.getData('text') ?? '');
    if (!text) return;
    e.preventDefault();
    const arr = [...this.digits()];
    const start = text.length >= this.length() ? 0 : i;
    text.split('').forEach((c, k) => start + k < arr.length && (arr[start + k] = c));
    this.commit(arr);
    this.focus(Math.min(start + text.length, this.length() - 1));
  }

  select(e: FocusEvent): void {
    (e.target as HTMLInputElement).select();
  }
}
