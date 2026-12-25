import { ChangeDetectionStrategy, Component, computed, input, signal, booleanAttribute } from '@angular/core';
import { IconComponent, IconName } from '../icons/icon.component';
import { DsControlBase, fieldClasses } from './control-base';
import { FieldFrameComponent } from './field-frame.component';

/**
 * Text input (feedback-modal-1 / login frames).
 *   <app-text-field formControlName="name" label="الاسم" placeholder="اكتب اسمك بالكامل" />
 *   <app-text-field formControlName="email" type="email" variant="auth" icon="envelope" label="البريد الإلكتروني" />
 *   <app-text-field formControlName="phone" type="tel" dir="ltr" placeholder="01xxxxxxxxx" />
 */
@Component({
  selector: 'app-text-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FieldFrameComponent, IconComponent],
  template: `
    <app-field-frame [label]="label()" [for]="id" [required]="showAsterisk()" [hint]="hint()" [error]="errorText()"
      [success]="success()" [variant]="variant()">
      <ng-container ngProjectAs="[fieldAside]"><ng-content select="[fieldAside]" /></ng-container>
      <div [class]="box()">
        @if (icon()) { <app-icon [name]="icon()!" [size]="19" class="text-[#6D8F7D]" /> }
        <input [id]="id" class="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-inherit placeholder:text-[color:var(--ds-ph,#AAA9A3)] placeholder:opacity-100 focus:outline-none focus:ring-0"
          [attr.type]="type()" [attr.name]="name() || null" [attr.placeholder]="placeholder() || null"
          [attr.autocomplete]="autocomplete() || null" [attr.inputmode]="inputmode() || null" [attr.maxlength]="maxlength()"
          [attr.dir]="dir() || null" [attr.aria-invalid]="hasError() || null"
          [attr.aria-describedby]="hasError() ? id + '-error' : hint() ? id + '-hint' : null"
          [disabled]="isDisabled()" [readOnly]="readonly()" [value]="value() ?? ''"
          (input)="onInput($event)" (focus)="focused.set(true)" (blur)="markTouched()" />
        <ng-content select="[fieldSuffix]" />
      </div>
    </app-field-frame>
  `,
})
export class TextFieldComponent extends DsControlBase<string> {
  type = input<'text' | 'email' | 'tel' | 'number' | 'url' | 'search' | 'date' | 'time' | 'datetime-local'>('text');
  placeholder = input('');
  name = input('');
  autocomplete = input('');
  inputmode = input('');
  maxlength = input<number | null>(null);
  dir = input<'rtl' | 'ltr' | ''>('');
  readonly = input(false, { transform: booleanAttribute });
  icon = input<IconName | null>(null);

  box = computed(() =>
    fieldClasses(this.variant(), { error: this.hasError(), success: !!this.success(), disabled: this.isDisabled() }),
  );

  onInput(e: Event): void {
    this.setValue((e.target as HTMLInputElement).value);
  }
}

/**
 * Password input with show/hide toggle (login-6). Pair with <app-password-checklist [value]="..."> for the rules.
 *   <app-password-field formControlName="password" label="كلمة المرور الجديدة" variant="auth" />
 */
@Component({
  selector: 'app-password-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FieldFrameComponent, IconComponent],
  template: `
    <app-field-frame [label]="label()" [for]="id" [required]="showAsterisk()" [hint]="hint()" [error]="errorText()"
      [success]="success()" [variant]="variant()">
      <ng-container ngProjectAs="[fieldAside]"><ng-content select="[fieldAside]" /></ng-container>
      <div [class]="box()">
        <app-icon name="lock" [size]="19" class="text-[#6D8F7D]" />
        <input [id]="id" class="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-inherit placeholder:text-[color:var(--ds-ph,#AAA9A3)] placeholder:opacity-100 focus:outline-none focus:ring-0"
          [attr.type]="shown() ? 'text' : 'password'" [attr.placeholder]="placeholder() || null"
          [attr.autocomplete]="autocomplete()" [attr.aria-invalid]="hasError() || null"
          [attr.aria-describedby]="hasError() ? id + '-error' : null"
          [disabled]="isDisabled()" [value]="value() ?? ''"
          (input)="onInput($event)" (focus)="focused.set(true)" (blur)="markTouched()" />
        <button type="button" class="-me-2 grid h-[30px] w-[30px] place-items-center rounded-lg text-[#7C8E83] hover:bg-primary-50 hover:text-primary-700"
          [attr.aria-label]="shown() ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'" [attr.aria-pressed]="shown()"
          (click)="shown.set(!shown())" [disabled]="isDisabled()">
          @if (shown()) { <app-icon name="eye-slash" [size]="18" /> } @else { <app-icon name="eye" [size]="30" /> }
        </button>
      </div>
    </app-field-frame>
  `,
})
export class PasswordFieldComponent extends DsControlBase<string> {
  placeholder = input('أدخل كلمة المرور');
  autocomplete = input<'current-password' | 'new-password'>('current-password');
  shown = signal(false);
  box = computed(() =>
    fieldClasses(this.variant(), { error: this.hasError(), success: !!this.success(), disabled: this.isDisabled() }),
  );
  onInput(e: Event): void {
    this.setValue((e.target as HTMLInputElement).value);
  }
}

/**
 * Multiline text (feedback-modal-1 "العنوان").
 *   <app-textarea-field formControlName="address" label="العنوان" placeholder="اكتب العنوان بالتفصيل" [rows]="4" />
 */
@Component({
  selector: 'app-textarea-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FieldFrameComponent],
  template: `
    <app-field-frame [label]="label()" [for]="id" [required]="showAsterisk()" [hint]="counterHint()" [error]="errorText()"
      [success]="success()" [variant]="variant()">
      <textarea [id]="id" [rows]="rows()" [attr.placeholder]="placeholder() || null" [attr.maxlength]="maxlength()"
        [attr.aria-invalid]="hasError() || null" [disabled]="isDisabled()" [value]="value() ?? ''"
        (input)="onInput($event)" (focus)="focused.set(true)" (blur)="markTouched()"
        [class]="classes()"></textarea>
    </app-field-frame>
  `,
})
export class TextareaFieldComponent extends DsControlBase<string> {
  placeholder = input('');
  rows = input(4);
  maxlength = input<number | null>(null);
  /** Show "12 / 500" under the field when maxlength is set. */
  counter = input(false, { transform: booleanAttribute });

  counterHint = computed(() => {
    const max = this.maxlength();
    if (this.counter() && max) return `${(this.value() ?? '').length} / ${max}`;
    return this.hint();
  });
  classes = computed(() => {
    const base =
      this.variant() === 'auth'
        ? 'rounded-[11px] bg-white border-line-auth text-[14px] placeholder:text-[#AAA9A3] placeholder:opacity-100'
        : 'rounded-xl bg-page border-line-input text-field placeholder:text-primary-500 placeholder:opacity-100';
    const st = this.hasError() ? '!border-danger' : 'hover:border-primary-400 focus:border-primary-700';
    return `block w-full min-h-[104px] resize-y border-[0.67px] px-3.5 py-[13px] text-ink transition focus:outline-none focus:ring-[3px] focus:ring-primary-100 ${base} ${st}`;
  });
  onInput(e: Event): void {
    this.setValue((e.target as HTMLTextAreaElement).value);
  }
}
