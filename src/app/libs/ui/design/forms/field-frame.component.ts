import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '../icons/icon.component';

/**
 * Label + control + hint/error/success line. Used by every field; also usable around custom content:
 *   <app-field-frame label="المحافظة" [error]="err"> <my-control /> </app-field-frame>
 */
@Component({
  selector: 'app-field-frame',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  host: { class: 'block' },
  template: `
    @if (label()) {
      <div class="mb-2 flex items-center justify-between gap-2">
        <label [attr.for]="for() || null"
          [class]="variant() === 'auth' ? 'text-[13px] font-medium leading-5 text-[#38443D]' : 'text-field-label text-ink'">
          {{ label() }}@if (required()) {<span class="text-danger ms-0.5" aria-hidden="true">*</span>}
        </label>
        <ng-content select="[fieldAside]" />
      </div>
    }
    <ng-content />
    @if (error()) {
      <p class="mt-1.5 flex items-center gap-1 text-[12px] leading-[18px] text-danger-text" role="alert" [attr.id]="for() ? for() + '-error' : null">
        {{ error() }}
      </p>
    } @else if (success()) {
      <p class="mt-1.5 flex items-center gap-[5px] text-caption text-success-text">
        <app-icon name="check-sm" [size]="14" />{{ success() }}
      </p>
    } @else if (hint()) {
      <p class="mt-1.5 text-[11.5px] leading-[18px] text-primary-500" [attr.id]="for() ? for() + '-hint' : null">{{ hint() }}</p>
    }
  `,
})
export class FieldFrameComponent {
  label = input('');
  for = input('');
  required = input(false);
  hint = input('');
  error = input<string | null>(null);
  success = input<string | null>(null);
  variant = input<'default' | 'auth'>('default');
}
