import {
  ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, inject, input, output, signal, viewChild,
} from '@angular/core';
import { IconComponent, IconName } from '../icons/icon.component';
import { DsControlBase } from './control-base';
import { FieldFrameComponent } from './field-frame.component';

export interface SelectOption<T = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

/**
 * Custom-styled dropdown (listbox) with keyboard support. Variants:
 *  - 'field'   form field look (feedback-modal-1 "اختر المحافظة"), uses [variant] default/auth like text fields
 *  - 'filter'  compact white dropdown of the filter bars (kit-tabs / org-c-sort "الأحدث تاريخاً")
 *  - 'labeled' big pill with an icon, small caption and bold value (meetups "المحافظة · جميع المحافظات")
 *   <app-select-field formControlName="governorate" label="المحافظة" placeholder="اختر المحافظة" [options]="govs" searchable />
 *   <app-select-field look="filter" [options]="sorts" [(ngModel)]="sort" />
 *   <app-select-field look="labeled" caption="المحافظة" icon="location-sm" [options]="govs" [(ngModel)]="gov" />
 * Emits (selected) too, for use without forms.
 */
@Component({
  selector: 'app-select-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FieldFrameComponent, IconComponent],
  host: { class: 'block', '(document:click)': 'onDocClick($event)' },
  template: `
    <app-field-frame [label]="label()" [for]="id" [required]="showAsterisk()" [hint]="hint()" [error]="errorText()" [variant]="variant()">
      <div class="relative">
        <button #trigger type="button" [id]="id" [class]="triggerClasses()" [disabled]="isDisabled()"
          aria-haspopup="listbox" [attr.aria-expanded]="open()" [attr.aria-controls]="id + '-list'"
          [attr.aria-invalid]="hasError() || null" (click)="toggle()" (keydown)="onTriggerKey($event)" (blur)="onBlur()">
          @switch (look()) {
            @case ('labeled') {
              <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-700">
                <app-icon [name]="icon() || 'location-sm'" [size]="20" />
              </span>
              <span class="flex min-w-0 flex-1 flex-col items-start text-right">
                <span class="text-[11.2px] font-medium leading-[13px] text-primary-600 opacity-[.72]">{{ caption() }}</span>
                <span class="truncate text-label text-ink">{{ selectedLabel() || placeholder() }}</span>
              </span>
              <app-icon name="chevron-down" [size]="18" class="text-primary-700 transition-transform" [class.rotate-180]="open()" />
            }
            @case ('filter') {
              <span class="truncate px-0 py-[5px]">{{ selectedLabel() || placeholder() }}</span>
              <app-icon name="sort-chevron" [size]="20" class="text-ink transition-transform" [class.rotate-180]="open()" />
            }
            @default {
              @if (icon()) { <app-icon [name]="icon()!" [size]="19" class="text-[#6D8F7D]" /> }
              <span class="flex-1 truncate text-right" [style.color]="selectedLabel() ? null : (variant() === 'auth' ? '#AAA9A3' : '#709E87')">{{ selectedLabel() || placeholder() }}</span>
              <app-icon name="chevron-down" [size]="18" class="text-primary-700 transition-transform" [class.rotate-180]="open()" />
            }
          }
        </button>

        @if (open()) {
          <div class="absolute inset-x-0 top-full z-50 mt-1.5 min-w-[180px] overflow-hidden rounded-xl border-[0.67px] border-line bg-white shadow-dropdown animate-fade-in">
            @if (searchable()) {
              <div class="border-b border-line p-2">
                <input #search type="search" class="h-9 w-full rounded-lg border-[0.67px] border-line bg-page px-3 text-[13px] focus:border-primary-600 focus:outline-none focus:ring-0"
                  placeholder="بحث..." [value]="query()" (input)="query.set($any($event.target).value); active.set(0)" (keydown)="onListKey($event)" />
              </div>
            }
            <ul [id]="id + '-list'" role="listbox" class="scrollbar-thin max-h-[264px] overflow-y-auto py-1" [attr.aria-activedescendant]="id + '-opt-' + active()">
              @for (o of filtered(); track $index; let i = $index) {
                <li [id]="id + '-opt-' + i" role="option" [attr.aria-selected]="o.value === value()" [attr.aria-disabled]="o.disabled || null"
                  class="mx-1 flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-[14px] text-ink"
                  [class.bg-primary-50]="i === active()" [class.font-bold]="o.value === value()" [class.text-primary-700]="o.value === value()"
                  [class.opacity-40]="o.disabled" (mousedown)="$event.preventDefault()" (mouseenter)="active.set(i)" (click)="choose(o)">
                  <span class="truncate">{{ o.label }}</span>
                  @if (o.value === value()) { <app-icon name="check" [size]="14" class="text-primary-700" /> }
                </li>
              } @empty {
                <li class="px-3 py-3 text-center text-[13px] text-muted">لا توجد نتائج</li>
              }
            </ul>
          </div>
        }
      </div>
    </app-field-frame>
  `,
})
export class SelectFieldComponent<T = string> extends DsControlBase<T> {
  private host = inject(ElementRef<HTMLElement>);
  options = input<SelectOption<T>[]>([]);
  placeholder = input('اختر');
  look = input<'field' | 'filter' | 'labeled'>('field');
  caption = input('');
  icon = input<IconName | null>(null);
  searchable = input(false, { transform: booleanAttribute });
  selected = output<T | null>();

  open = signal(false);
  active = signal(0);
  query = signal('');
  private trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private searchBox = viewChild<ElementRef<HTMLInputElement>>('search');

  selectedLabel = computed(() => this.options().find(o => o.value === this.value())?.label ?? '');
  filtered = computed(() => {
    const q = this.query().trim();
    return q ? this.options().filter(o => o.label.includes(q)) : this.options();
  });

  triggerClasses = computed(() => {
    const err = this.hasError();
    switch (this.look()) {
      case 'labeled':
        return `flex h-[60px] w-full min-w-[240px] items-center gap-3 rounded-2xl border-[0.67px] bg-page px-3 shadow-[0_5px_14px_rgba(37,65,51,0.07)] transition hover:border-primary-600 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-100 ${err ? 'border-danger' : 'border-primary-700/25'}`;
      case 'filter':
        return `flex h-[39px] w-full items-center justify-between gap-3 overflow-hidden rounded-lg border-[0.67px] bg-white ps-2.5 pe-2.5 text-[11px] text-ink transition hover:border-primary-400 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-100 ${err ? 'border-danger' : 'border-line'}`;
      default: {
        const base =
          this.variant() === 'auth'
            ? 'h-12 rounded-[11px] bg-white border-line-auth text-[14px]'
            : 'h-[50px] rounded-xl bg-page border-line-input text-field';
        return `flex w-full items-center gap-2 border-[0.67px] px-3.5 text-ink transition hover:border-primary-400 focus:border-primary-700 focus:outline-none focus:ring-[3px] focus:ring-primary-100 disabled:opacity-60 ${base} ${err ? '!border-danger' : ''}`;
      }
    }
  });

  toggle(): void {
    this.open() ? this.close() : this.openList();
  }

  openList(): void {
    if (this.isDisabled()) return;
    this.query.set('');
    const idx = this.options().findIndex(o => o.value === this.value());
    this.active.set(Math.max(0, idx));
    this.open.set(true);
    if (this.searchable()) queueMicrotask(() => this.searchBox()?.nativeElement.focus());
  }

  close(refocus = false): void {
    this.open.set(false);
    if (refocus) this.trigger()?.nativeElement.focus();
  }

  choose(o: SelectOption<T>): void {
    if (o.disabled) return;
    this.setValue(o.value);
    this.selected.emit(o.value);
    this.close(true);
    this.markTouched();
  }

  onBlur(): void {
    if (!this.open()) this.markTouched();
  }

  onTriggerKey(e: KeyboardEvent): void {
    if (!this.open() && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      this.openList();
      return;
    }
    if (this.open()) this.onListKey(e);
  }

  onListKey(e: KeyboardEvent): void {
    const list = this.filtered();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.active.set(Math.min(list.length - 1, this.active() + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.active.set(Math.max(0, this.active() - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const o = list[this.active()];
      if (o) this.choose(o);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      this.close(true);
    } else if (e.key === 'Tab') {
      this.close();
    }
  }

  onDocClick(e: Event): void {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.close();
  }
}
