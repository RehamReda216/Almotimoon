import { ChangeDetectionStrategy, Component, ElementRef, computed, input, viewChildren } from '@angular/core';
import { IconComponent } from '../icons/icon.component';
import { DsControlBase } from './control-base';
import { FieldFrameComponent } from './field-frame.component';
import { PASSWORD_RULES } from './validators';

/**
 * Password requirement chips (login-6). Green when met, grey otherwise.
 *   <app-password-checklist [value]="form.controls.password.value" />
 */
@Component({
  selector: 'app-password-checklist',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  host: { class: 'flex flex-wrap gap-2', role: 'list', 'aria-label': 'متطلبات كلمة المرور' },
  template: `
    @for (r of rules(); track r.key) {
      <span role="listitem" class="inline-flex items-center gap-1 rounded-full border-[0.67px] px-[9px] py-[5px] text-tiny transition-colors"
        [class]="r.ok ? 'border-[#C8DFD2] bg-primary-50 text-primary-700' : 'border-[#E2E1DA] bg-[#FAF9F5] text-[#999A94]'">
        <app-icon name="check" [size]="14" />
        {{ r.label }}<span class="sr-only">{{ r.ok ? '(متحقق)' : '(غير متحقق)' }}</span>
      </span>
    }
  `,
})
export class PasswordChecklistComponent {
  value = input<string | null | undefined>('');
  rules = computed(() => PASSWORD_RULES.map(r => ({ key: r.key, label: r.label, ok: r.test(this.value() ?? '') })));
}

/**
 * Checkbox (login "تذكرني", filters, terms).
 *   <app-checkbox formControlName="remember">تذكرني</app-checkbox>
 */
@Component({
  selector: 'app-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  host: { class: 'inline-block' },
  template: `
    <label class="group inline-flex cursor-pointer select-none items-center gap-2 text-[14px] font-medium text-primary-700"
      [class.opacity-50]="isDisabled()" [class.cursor-not-allowed]="isDisabled()">
      <input type="checkbox" class="peer sr-only" [checked]="!!value()" [disabled]="isDisabled()"
        (change)="toggle($event)" (blur)="markTouched()" [attr.aria-invalid]="hasError() || null" />
      <span class="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[4px] border border-primary-600 bg-white text-white transition
        peer-checked:border-primary-700 peer-checked:bg-primary-700 peer-focus-visible:ring-[3px] peer-focus-visible:ring-primary-200 group-hover:border-primary-700"
        [style.border-color]="hasError() ? '#A7554E' : null">
        @if (value()) { <app-icon name="check" [size]="12" /> }
      </span>
      <span><ng-content /></span>
    </label>
    @if (errorText()) { <p class="mt-1 text-[12px] text-danger-text">{{ errorText() }}</p> }
  `,
})
export class CheckboxComponent extends DsControlBase<boolean> {
  toggle(e: Event): void {
    this.setValue((e.target as HTMLInputElement).checked);
  }
}

export interface RadioCardOption<T = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

/**
 * Segmented radio cards (feedback-modal-1 "نوع المنظم": فرد / مطعم).
 *   <app-radio-cards formControlName="applicant_type" label="نوع المنظم"
 *     [options]="[{value:'individual',label:'فرد',description:'منظم مستقل'},{value:'restaurant',label:'مطعم',description:'مطعم أو جهة'}]" />
 */
@Component({
  selector: 'app-radio-cards',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FieldFrameComponent],
  template: `
    <app-field-frame [label]="label()" [for]="id" [required]="showAsterisk()" [hint]="hint()" [error]="errorText()" [variant]="variant()">
      <div [id]="id" role="radiogroup" [attr.aria-label]="label() || null"
        class="flex gap-0 rounded-xl border-[0.67px] border-line-soft bg-primary-50 p-[5px]">
        @for (o of options(); track o.value; let i = $index) {
          <button #opt type="button" role="radio" [attr.aria-checked]="o.value === value()"
            [attr.tabindex]="(o.value === value() || (value() === null && i === 0)) ? 0 : -1"
            [disabled]="isDisabled() || o.disabled"
            (click)="select(o.value)" (keydown)="onKey($event, i)" (blur)="markTouched()"
            class="flex min-h-14 flex-1 flex-col items-center justify-center rounded-[9px] border-[0.67px] px-4 py-[9px] text-center transition"
            [class]="o.value === value()
              ? 'border-line-soft bg-paper text-ink shadow-[0_4px_13px_rgba(55,98,77,0.10)]'
              : 'border-transparent text-primary-500 hover:text-primary-700'">
            <span class="text-[13.6px] font-bold leading-5">{{ o.label }}</span>
            @if (o.description) { <span class="text-[10.56px] leading-4">{{ o.description }}</span> }
          </button>
        }
      </div>
    </app-field-frame>
  `,
})
export class RadioCardsComponent<T = string> extends DsControlBase<T> {
  options = input<RadioCardOption<T>[]>([]);
  private buttons = viewChildren<ElementRef<HTMLButtonElement>>('opt');

  select(v: T): void {
    this.setValue(v);
  }
  onKey(e: KeyboardEvent, i: number): void {
    const opts = this.options();
    // RTL: ArrowLeft moves forward
    const delta = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (i + delta + opts.length) % opts.length;
    this.select(opts[next].value);
    this.buttons()[next]?.nativeElement.focus();
  }
}
