import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, inject, input, model, output, signal } from '@angular/core';
import { DashIconComponent } from './dash-icon.component';
import { BadgeTone, initials } from './dash-utils';

/**
 * Page title row (dash-* frames): title + subtitle on the right, actions (export / preview) on the left.
 *   <dash-page-head title="المتطوعون" subtitle="…"><dash-export-menu (export)="…" /></dash-page-head>
 */
@Component({
  selector: 'dash-page-head',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap items-center justify-between gap-3' },
  template: `
    <div class="min-w-0">
      <h1 class="font-extrabold text-ink-dash" [class]="size() === 'xl' ? 'text-[26px] leading-[31px]' : size() === 'lg' ? 'text-[24px] leading-9' : 'text-[22px] leading-[26px]'">{{ title() }}</h1>
      @if (subtitle()) {
        <p class="text-[#7A9E8A]" [class]="size() === 'md' ? 'pt-[3px] text-[12px] leading-[18px]' : 'pt-1 text-[13px] leading-5'" [class.!text-primary-600]="size() === 'xl'">{{ subtitle() }}</p>
      }
    </div>
    <div class="flex items-center gap-2 no-print"><ng-content /></div>
  `,
})
export class DashPageHeadComponent {
  title = input.required<string>();
  subtitle = input('');
  /** xl = home greeting (26px), lg = profile (24px), md = list pages (22px) */
  size = input<'xl' | 'lg' | 'md'>('md');
}

/** "تصدير" pill with an Excel / PDF menu. */
@Component({
  selector: 'dash-export-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DashIconComponent],
  host: { class: 'relative inline-block' },
  template: `
    <button type="button" (click)="open.set(!open())" [attr.aria-expanded]="open()" aria-haspopup="menu" [disabled]="disabled()"
      class="flex h-[39px] items-center gap-1.5 rounded-[40px] border-[1.33px] border-[rgba(55,98,77,0.09)] bg-white px-4 text-[13px] font-medium leading-5 text-primary-700 transition hover:bg-primary-50 disabled:opacity-50">
      <dash-icon name="download" [size]="14" />
      <span>تصدير</span>
      <dash-icon name="chevron-down" [size]="12" class="transition" [class.rotate-180]="open()" />
    </button>
    @if (open()) {
      <div role="menu" class="absolute end-0 top-[calc(100%+6px)] z-30 w-44 overflow-hidden rounded-2xl border border-[rgba(55,98,77,0.09)] bg-white py-1.5 shadow-dropdown animate-fade-in">
        <button type="button" role="menuitem" (click)="pick('excel')" class="flex w-full items-center gap-2 px-4 py-2 text-start text-[13px] font-medium text-ink-dash hover:bg-primary-50">
          <span class="grid h-6 w-6 place-items-center rounded-md bg-[#E2F2E9] text-[10px] font-extrabold text-success">XLS</span> Excel
        </button>
        <button type="button" role="menuitem" (click)="pick('pdf')" class="flex w-full items-center gap-2 px-4 py-2 text-start text-[13px] font-medium text-ink-dash hover:bg-primary-50">
          <span class="grid h-6 w-6 place-items-center rounded-md bg-[#FEF2F2] text-[10px] font-extrabold text-[#E53935]">PDF</span> PDF
        </button>
      </div>
    }
  `,
})
export class DashExportMenuComponent {
  private el = inject(ElementRef<HTMLElement>);
  disabled = input(false);
  export = output<'excel' | 'pdf'>();
  open = signal(false);

  pick(kind: 'excel' | 'pdf'): void {
    this.open.set(false);
    this.export.emit(kind);
  }

  @HostListener('document:click', ['$event'])
  onDoc(e: MouseEvent): void {
    if (this.open() && !this.el.nativeElement.contains(e.target as Node)) this.open.set(false);
  }

  @HostListener('document:keydown.escape')
  onEsc(): void {
    this.open.set(false);
  }
}

export interface DashPill<T extends string = string> {
  value: T;
  label: string;
  count?: number | null;
}

/** Filter pills with counts (الكل / نشط / …). DOM order = right to left. */
@Component({
  selector: 'dash-filter-pills',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap items-center gap-2', role: 'tablist' },
  template: `
    @for (o of options(); track o.value) {
      <button type="button" role="tab" [attr.aria-selected]="value() === o.value" (click)="select(o.value)"
        class="flex h-[31px] items-center gap-[5px] rounded-[40px] border-[1.33px] px-[14px] text-[12px] leading-[18px] transition"
        [class]="value() === o.value
          ? 'border-transparent bg-dash-nav-active font-bold text-white shadow-[0_4px_12px_rgba(55,98,77,0.20)]'
          : 'border-[rgba(55,98,77,0.09)] bg-white font-medium text-primary-700 hover:bg-primary-50'">
        @if (o.count !== undefined && o.count !== null) {
          <span class="rounded-[40px] px-1.5 py-px text-[10px] font-bold leading-[15px]"
            [class]="value() === o.value ? 'bg-white/[0.18] text-white/80' : 'bg-primary-50 text-primary-600'">{{ o.count }}</span>
        }
        <span>{{ o.label }}</span>
      </button>
    }
  `,
})
export class DashFilterPillsComponent {
  options = input.required<DashPill[]>();
  value = model<string>('');
  changed = output<string>();

  select(v: string): void {
    if (v === this.value()) return;
    this.value.set(v);
    this.changed.emit(v);
  }
}

/** Search box (42px, r14) with the search icon on the left. Emits debounced queries. */
@Component({
  selector: 'dash-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DashIconComponent],
  host: { class: 'relative block' },
  template: `
    <input type="search" [value]="value()" (input)="onInput($any($event.target).value)" [placeholder]="placeholder()" [attr.aria-label]="placeholder()"
      class="h-[42px] w-full rounded-[14px] border-[1.33px] border-[rgba(55,98,77,0.09)] bg-white py-2.5 pe-[38px] ps-[14px] text-[13px] text-ink-dash placeholder:text-ink-dash/50 focus:border-primary-300 focus:outline-none focus:ring-[3px] focus:ring-primary-100" />
    <dash-icon name="search" [size]="15" class="pointer-events-none absolute end-[13px] top-1/2 -translate-y-1/2 text-[#7A9E8A]" />
  `,
})
export class DashSearchComponent {
  placeholder = input('');
  value = model('');
  search = output<string>();
  private timer?: ReturnType<typeof setTimeout>;

  onInput(v: string): void {
    this.value.set(v);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.search.emit(v.trim()), 300);
  }
}

const TONES: Record<BadgeTone, string> = {
  green: 'bg-primary-50 text-primary-700',
  red: 'bg-[#FEF2F2] text-[#E53935]',
  amber: 'bg-[#FFFBEB] text-[#F59E0B]',
  blue: 'bg-[#EFF6FF] text-[#3B82F6]',
  gold: 'bg-[#F5F0D8] text-[#91843B]',
  gray: 'bg-[#F7F4EA] text-[#7A9E8A]',
};

/** StatusBadge (11px bold pill). */
@Component({
  selector: 'dash-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'cls()' },
  template: `<ng-content />`,
})
export class DashBadgeComponent {
  tone = input<BadgeTone>('green');
  cls = computed(() => `inline-flex items-center whitespace-nowrap rounded-[40px] px-2.5 py-[3px] text-[11px] font-bold leading-4 ${TONES[this.tone()]}`);
}

/** Round initials avatar with a gradient (or a photo when `src` is set). */
@Component({
  selector: 'dash-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'relative inline-grid shrink-0 place-items-center overflow-hidden font-bold text-white',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
    '[style.border-radius]': 'radius() ?? "9999px"',
    '[style.background]': 'gradient()',
    '[style.font-size.px]': 'size() * 0.31',
  },
  template: `
    @if (src(); as s) {
      <img [src]="s" [alt]="name()" class="absolute inset-0 h-full w-full object-cover" loading="lazy" />
    } @else {
      <span aria-hidden="true">{{ letters() }}</span>
      <span class="sr-only">{{ name() }}</span>
    }
  `,
})
export class DashAvatarComponent {
  name = input('');
  src = input<string | null>(null);
  size = input(64);
  gradient = input<string>('linear-gradient(145deg,#37624D 0%,rgba(55,98,77,.73) 100%)');
  radius = input<string | null>(null);
  letters = computed(() => initials(this.name()));
}

/** Skeleton block (white card shimmer). */
@Component({
  selector: 'dash-skel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block animate-pulse rounded-[24px] bg-white/70 border-[0.67px] border-[rgba(55,98,77,0.09)]' },
  template: ``,
})
export class DashSkeletonComponent {}

/** Error / retry strip. */
@Component({
  selector: 'dash-error',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#F3C9C4] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#A44A45]' },
  template: `
    <span>{{ message() || 'تعذّر تحميل البيانات.' }}</span>
    <button type="button" (click)="retry.emit()" class="rounded-[40px] bg-white px-4 py-1.5 text-[12px] font-bold text-primary-700 hover:bg-primary-50">إعادة المحاولة</button>
  `,
})
export class DashErrorComponent {
  message = input('');
  retry = output<void>();
}

export const DASH_UI = [
  DashIconComponent, DashPageHeadComponent, DashExportMenuComponent, DashFilterPillsComponent, DashSearchComponent,
  DashBadgeComponent, DashAvatarComponent, DashSkeletonComponent, DashErrorComponent,
] as const;

/** Card surface used by every dash-* frame. */
export const DASH_CARD = 'rounded-[24px] border-[0.67px] border-[rgba(55,98,77,0.09)] bg-white shadow-dash';
