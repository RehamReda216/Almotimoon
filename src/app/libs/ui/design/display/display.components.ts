import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, model, output } from '@angular/core';
import { IconComponent, IconName } from '../icons/icon.component';

// ─── Section title ────────────────────────────────────────────────────────────

/**
 * Section heading flanked by #4A8266 lines (home "التجمعات القادمة", kit-divider "التجمعات السابقة").
 *   <app-section-heading title="التجمعات السابقة" subtitle="أثرٌ باقٍ تحكيه صور اللقاء وكلمات المتطوعين" />
 *   <app-section-heading title="التجمعات القادمة" lines="solid" />
 *   <app-section-heading title="التجمعات الحالية في"> <app-select-field look="labeled" … /> </app-section-heading>
 * lines: 'fade' (kit-divider, lines fade towards the title) | 'solid' (home) | 'none'.
 */
@Component({
  selector: 'app-section-heading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="flex items-center gap-4 md:gap-[26px]">
      @if (lines() !== 'none') {
        <span class="h-px flex-1" [class]="lines() === 'solid' ? 'bg-primary-600' : 'bg-line-start'" aria-hidden="true"></span>
      }
      <div class="flex shrink-0 flex-wrap items-center justify-center gap-4">
        <h2 [class]="titleClass()">{{ title() }}</h2>
        <ng-content />
      </div>
      @if (lines() !== 'none') {
        <span class="h-px flex-1" [class]="lines() === 'solid' ? 'bg-primary-600' : 'bg-line-end'" aria-hidden="true"></span>
      }
    </div>
    @if (subtitle()) {
      <p class="pt-2 text-center text-paragraph2 opacity-75" [class]="subtitleTone() === 'green' ? 'text-primary-600' : 'text-primary-700'">{{ subtitle() }}</p>
    }
  `,
})
export class SectionHeadingComponent {
  title = input.required<string>();
  subtitle = input('');
  subtitleTone = input<'default' | 'green'>('default');
  lines = input<'fade' | 'solid' | 'none'>('fade');
  size = input<'lg' | 'md'>('lg');
  titleClass = computed(() =>
    this.size() === 'lg'
      ? 'text-center text-[24px] font-bold leading-9 text-ink md:text-section-title'
      : 'text-center text-[24px] font-bold leading-9 text-ink',
  );
}

// ─── Stats card ──────────────────────────────────────────────────────────────

/**
 * Stats cards.
 *  - variant="outline" (home): 1px #709E87 border, r12, 60px icon image, Roboto 700 32px number, 16px label
 *  - variant="raised"  (profile dashboards vol-1 / org-1): r25 beige card with inset shadow, title pill + icon
 *  - variant="dash"    (admin dash-home): white r24 card, tinted icon tile, delta chip, 28px ExtraBold number
 *   <app-stats-card variant="outline" [image]="assets.stats.meals" value="1,234" label="الوجبات المشاركة" />
 *   <app-stats-card variant="raised" icon="calendar" label="التجمعات القادمة" value="3" caption="لقاءات هذا الأسبوع" />
 *   <app-stats-card variant="dash" icon="user" label="المتطوعون" value="3,842" [delta]="14" caption="مقارنةً بالشهر الماضي" />
 */
@Component({
  selector: 'app-stats-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  host: { class: 'block' },
  template: `
    @switch (variant()) {
      @case ('outline') {
        <div class="flex h-full flex-col items-center gap-[18px] rounded-xl border border-primary-500 px-6 py-[17px] text-center md:px-[50px]">
          @if (image()) { <img [src]="image()" alt="" class="h-[60px] w-[60px] object-contain" /> }
          @else if (icon()) { <app-icon [name]="icon()!" [size]="48" class="text-primary-700" /> }
          <p class="font-roboto text-[32px] font-bold leading-[38px] text-ink">{{ value() }}</p>
          <p class="text-card-label text-ink">{{ label() }}</p>
        </div>
      }
      @case ('raised') {
        <div class="flex h-full flex-col gap-4 rounded-[25px] bg-page px-2.5 py-5 shadow-stat">
          <div class="px-2.5">
            <div class="flex h-[39px] items-center gap-2.5 rounded-[50px] bg-card px-2.5">
              @if (icon()) { <app-icon [name]="icon()!" [size]="24" class="text-primary-700" /> }
              <span class="flex-1 text-center text-[20px] font-medium leading-6 text-ink md:text-subtitle">{{ label() }}</span>
            </div>
          </div>
          <div class="flex flex-col items-center gap-2.5 px-2.5">
            <p class="text-[36px] font-medium leading-[43px] text-primary-700">{{ value() }}</p>
            <p class="min-h-[18px] text-notes text-primary-700">{{ caption() }}</p>
          </div>
        </div>
      }
      @default {
        <div class="flex h-full flex-col rounded-3xl border-[0.67px] border-primary-700/[.09] bg-white p-5 shadow-dash">
          <div class="flex items-end gap-0">
            <span class="grid h-9 w-9 place-items-center rounded-xl text-primary-700" [style.background]="tint()">
              @if (icon()) { <app-icon [name]="icon()!" [size]="18" /> }
            </span>
            @if (delta() !== null) {
              <span class="ms-0 inline-flex items-center rounded-[40px] bg-primary-50 px-[9px] py-[3px] text-[11px] font-bold leading-4"
                [class.text-primary-700]="delta()! >= 0" [class.text-danger]="delta()! < 0" dir="ltr">
                {{ delta()! >= 0 ? '↑ +' : '↓ ' }}{{ delta() }}%
              </span>
            }
          </div>
          <p class="pt-3 text-[28px] font-extrabold leading-7 text-ink-dash">{{ value() }}</p>
          <p class="pt-0.5 text-[13px] font-bold leading-5 text-ink-dash">{{ label() }}</p>
          @if (caption()) { <p class="pt-px text-caption text-[#7A9E8A]">{{ caption() }}</p> }
        </div>
      }
    }
  `,
})
export class StatsCardComponent {
  variant = input<'outline' | 'raised' | 'dash'>('outline');
  label = input.required<string>();
  value = input<string | number | null>('');
  caption = input('');
  icon = input<IconName | null>(null);
  image = input<string | null>(null);
  /** dash variant: % change vs last period. */
  delta = input<number | null>(null);
  /** dash variant: icon tile colour (#EFF6F2, #DDEEE6, #F5F0D8 in the frames). */
  tint = input('#EFF6F2');
}

// ─── Pill / badge / tag ─────────────────────────────────────────────────────

export type PillTone =
  | 'green' // solid #37624D
  | 'soft' // #EFF6F2 / #37624D
  | 'mint' // #DEEDE6 / #254133
  | 'beige' // #F0EDDB / #254133
  | 'waiting' // color page/bg/label waiting #91843B / #F8F6ED
  | 'success' // #E2F2E9 / #336B51
  | 'danger' // #F9E8E2 / #A7554E
  | 'gray' // #F1F0EA / #8A8878
  | 'overlay' // on images: #F8F6ED/94% + shadow ("متبقي 2 متطوع", "30 متطوعًا")
  | 'white';
const PILL_TONES: Record<PillTone, string> = {
  green: 'bg-primary-700 text-page',
  soft: 'bg-primary-50 text-primary-700',
  mint: 'bg-primary-100 text-ink',
  beige: 'bg-card text-ink',
  waiting: 'bg-secondary-600 text-page',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  gray: 'bg-[#F1F0EA] text-muted',
  overlay: 'bg-page/[.94] text-primary-700 shadow-badge',
  white: 'bg-white text-ink border-[0.67px] border-line',
};

/**
 * Small rounded label. size sm = 11px chips (tables), md = 13px, lg = 16px bold (image overlays).
 *   <app-pill tone="overlay" size="lg">متبقي 2 متطوع</app-pill>
 *   <app-pill tone="success" dot>تم</app-pill>
 *   <app-status-pill [state]="meetup.state" />
 */
@Component({
  selector: 'app-pill',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  host: { '[class]': 'classes()' },
  template: `
    @if (dot()) { <span class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true"></span> }
    @if (icon()) { <app-icon [name]="icon()!" [size]="size() === 'lg' ? 18 : 14" /> }
    <ng-content />
  `,
})
export class PillComponent {
  tone = input<PillTone>('soft');
  size = input<'sm' | 'md' | 'lg'>('md');
  dot = input(false, { transform: booleanAttribute });
  icon = input<IconName | null>(null);
  classes = computed(() => {
    const size =
      this.size() === 'lg'
        ? 'rounded-xl px-3 py-1.5 text-label'
        : this.size() === 'sm'
          ? 'rounded-full px-2 py-0.5 text-[11px] font-bold leading-4'
          : 'rounded-full px-3 py-1 text-[13px] font-bold leading-5';
    return `inline-flex items-center gap-1.5 whitespace-nowrap ${size} ${PILL_TONES[this.tone()]}`;
  });
}

export type MeetupStateValue = 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
const STATE_PILL: Record<MeetupStateValue, { label: string; tone: PillTone }> = {
  upcoming: { label: 'قادم', tone: 'soft' },
  ongoing: { label: 'نشط وقائم', tone: 'waiting' },
  completed: { label: 'تم', tone: 'success' },
  cancelled: { label: 'ملغي', tone: 'danger' },
};

/** Meetup state pill using the contract `state` values. */
@Component({
  selector: 'app-status-pill',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PillComponent],
  template: `<app-pill [tone]="cfg().tone" [size]="size()" dot>{{ label() || cfg().label }}</app-pill>`,
})
export class StatusPillComponent {
  state = input.required<MeetupStateValue | string>();
  label = input('');
  size = input<'sm' | 'md' | 'lg'>('sm');
  cfg = computed(() => STATE_PILL[this.state() as MeetupStateValue] ?? { label: this.state(), tone: 'gray' as PillTone });
}

// ─── Segmented filter / tabs with counts ──────────────────────────────────────

export interface SegmentOption<T = string> {
  value: T;
  label: string;
  count?: number | null;
  disabled?: boolean;
}

/**
 * Segmented filter with count bubbles (kit-tabs, org-c-status, org-c-source, org-c-tabs).
 *  - look="status" (حالة التجمع): separate buttons, active #37624D
 *  - look="source" (مصدر التجمعات): joined halves, active #4A8266
 *  - look="tabs"   (أنواع ملاحظات المتطوعين): white buttons on #F8F6ED/58%, active #DEEDE6
 *   <app-segmented look="status" [options]="[{value:'all',label:'الكل',count:3},{value:'ongoing',label:'نشط وقائم',count:2}]" [(value)]="state" />
 * The visual order follows the DOM order (RTL: first option is on the right).
 */
@Component({
  selector: 'app-segmented',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-block max-w-full' },
  template: `
    <div role="tablist" [attr.aria-label]="ariaLabel() || null" [class]="containerClass()">
      @for (o of options(); track o.value; let i = $index; let first = $first; let last = $last) {
        <button type="button" role="tab" [attr.aria-selected]="o.value === value()" [disabled]="o.disabled"
          (click)="pick(o.value)" [class]="buttonClass(o.value === value(), first, last)">
          <span>{{ o.label }}</span>
          @if (o.count !== undefined && o.count !== null) {
            <span class="inline-grid h-[22px] min-w-[22px] place-items-center rounded-full px-1.5 text-[9px] font-bold leading-3 text-ink"
              [class]="countClass(o.value === value())">{{ o.count }}</span>
          }
        </button>
      }
    </div>
  `,
})
export class SegmentedComponent<T = string> {
  options = input<SegmentOption<T>[]>([]);
  value = model<T | null>(null);
  look = input<'status' | 'source' | 'tabs'>('status');
  /** Stretch buttons to fill the width (mobile layouts). */
  block = input(false, { transform: booleanAttribute });
  ariaLabel = input('');
  changed = output<T>();

  containerClass = computed(() => {
    const base = 'no-scrollbar flex max-w-full overflow-x-auto rounded-xl p-1';
    const w = this.block() ? 'w-full' : '';
    if (this.look() === 'tabs') return `${base} ${w} gap-1.5 bg-page/[.58]`;
    if (this.look() === 'source') return `${base} ${w} gap-0 bg-primary-50/[.84]`;
    return `${base} ${w} gap-1 bg-primary-50/[.84]`;
  });

  buttonClass(active: boolean, first: boolean, last: boolean): string {
    const base = `inline-flex min-h-[39px] shrink-0 items-center justify-center gap-2 whitespace-nowrap px-3 py-2 text-tiny transition ${this.block() ? 'flex-1' : ''}`;
    switch (this.look()) {
      case 'tabs':
        return `${base} !min-h-[38px] rounded-[9px] px-2 ${active ? 'bg-primary-100 font-medium text-ink' : 'bg-white text-muted hover:text-ink'}`;
      case 'source': {
        // RTL: the first button is on the right → round its right corners
        const radius = first ? 'rounded-e-none rounded-s-[9px]' : last ? 'rounded-s-none rounded-e-[9px]' : 'rounded-none';
        return `${base} flex-1 ${radius} ${active ? 'bg-primary-600 font-medium text-page shadow-tab' : 'text-ink hover:bg-white/60'}`;
      }
      default:
        return `${base} rounded-[9px] ${active ? 'bg-primary-700 font-medium text-page shadow-tab' : 'text-ink hover:bg-white/60'}`;
    }
  }

  countClass(active: boolean): string {
    if (this.look() === 'tabs') return active ? 'bg-page' : 'bg-primary-500/[.16]';
    return active ? 'bg-card' : 'bg-primary-100';
  }

  pick(v: T): void {
    if (v === this.value()) return;
    this.value.set(v);
    this.changed.emit(v);
  }
}

// ─── Star rating ─────────────────────────────────────────────────────────────

/**
 * Stars (#E1AA43). Display: <app-star-rating [value]="4.5" />. Input: <app-star-rating editable [(value)]="rating" [size]="32" />
 */
@Component({
  selector: 'app-star-rating',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  host: { class: 'inline-flex' },
  template: `
    @if (editable()) {
      <div role="radiogroup" [attr.aria-label]="ariaLabel()" class="flex gap-1" dir="ltr" (mouseleave)="hover = 0">
        @for (n of stars(); track n) {
          <button type="button" role="radio" [attr.aria-checked]="n === value()" [attr.aria-label]="n + ' من 5'"
            class="rounded transition hover:scale-110 focus-visible:ring-2 focus-visible:ring-primary-300"
            [class]="n <= (hover || value() || 0) ? 'text-star' : 'text-primary-100'"
            (mouseenter)="hover = n" (click)="set(n)" (keydown)="onKey($event)">
            <app-icon name="star" [size]="size()" />
          </button>
        }
      </div>
    } @else {
      <div class="flex gap-0.5" dir="ltr" role="img" [attr.aria-label]="'التقييم ' + (value() ?? 0) + ' من 5'">
        @for (n of stars(); track n) {
          <span class="relative inline-flex" [style.width.px]="size()" [style.height.px]="size()">
            <app-icon name="star" [size]="size()" class="absolute inset-0" [class]="onDark() ? 'text-white/25' : 'text-primary-100'" />
            <span class="absolute inset-y-0 left-0 overflow-hidden text-star" [style.width.%]="fill(n)">
              <app-icon name="star" [size]="size()" />
            </span>
          </span>
        }
      </div>
    }
  `,
})
export class StarRatingComponent {
  value = model<number | null>(0);
  editable = input(false, { transform: booleanAttribute });
  size = input(16);
  onDark = input(false, { transform: booleanAttribute });
  ariaLabel = input('التقييم');
  hover = 0;
  stars = computed(() => [1, 2, 3, 4, 5]);

  fill(n: number): number {
    const v = this.value() ?? 0;
    return Math.max(0, Math.min(1, v - (n - 1))) * 100;
  }
  set(n: number): void {
    this.value.set(n);
  }
  onKey(e: KeyboardEvent): void {
    const v = this.value() ?? 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') this.value.set(Math.min(5, v + 1));
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') this.value.set(Math.max(1, v - 1));
    else return;
    e.preventDefault();
  }
}

// ─── Avatar ──────────────────────────────────────────────────────────────────

/** Two Arabic initials: "أحمد السعيد" → "أس", single name → first two letters ("أح"). */
export function initialsOf(name?: string | null): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '؟';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return parts[0][0] + parts[1][0];
}

/**
 * Round avatar with initials fallback (dashboards use "أح").
 *   <app-avatar [src]="user.profilePicture | media: ''" [name]="user.name" [size]="80" ring />
 *   <app-avatar [name]="'أحمد'" [size]="32" shape="rounded" />    (dash header: r12, 2px #DDEEE6 border)
 */
@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative inline-flex shrink-0', '[style.width.px]': 'size()', '[style.height.px]': 'size()' },
  template: `
    @if (src() && !failed) {
      <img [src]="src()" [alt]="name() || ''" (error)="failed = true" [class]="frame()" class="h-full w-full object-cover" />
    } @else {
      <span [class]="frame()" class="grid h-full w-full place-items-center bg-primary-100 font-bold text-primary-700"
        [style.font-size.px]="size() * 0.38" role="img" [attr.aria-label]="name() || null">{{ initials() }}</span>
    }
    @if (online()) {
      <span class="absolute bottom-[4%] end-[4%] rounded-full border-[2.67px] border-page bg-success-dot"
        [style.width.px]="size() * 0.19" [style.height.px]="size() * 0.19" aria-label="متاح الآن"></span>
    }
  `,
})
export class AvatarComponent {
  src = input<string | null | undefined>(null);
  name = input<string | null | undefined>('');
  size = input(40);
  shape = input<'circle' | 'rounded'>('circle');
  /** Light ring around the photo (header: 5px #F8F6ED, hero: 4.67px #EFF6F2). */
  ring = input<'none' | 'page' | 'mint' | 'thin'>('none');
  online = input(false, { transform: booleanAttribute });
  failed = false;
  initials = computed(() => initialsOf(this.name()));
  frame = computed(() => {
    const shape = this.shape() === 'rounded' ? 'rounded-xl' : 'rounded-full';
    const ring = {
      none: '',
      page: 'outline outline-[5px] outline-page',
      mint: 'border-[4.67px] border-primary-50',
      thin: 'border-2 border-[#DDEEE6]',
    }[this.ring()];
    return `${shape} ${ring}`;
  });
}

// ─── Empty state, skeleton, progress ────────────────────────────────────────

/**
 * Empty state. <app-ds-empty title="لا توجد تجمعات بعد" text="…"><button appBtn>…</button></app-ds-empty>
 * image defaults to the 3D charity box illustration; pass icon="inbox" for a lighter version.
 */
@Component({
  selector: 'app-ds-empty',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  host: { class: 'block' },
  template: `
    <div class="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
      @if (icon()) {
        <span class="grid h-16 w-16 place-items-center rounded-full bg-primary-50 text-primary-600"><app-icon [name]="icon()!" [size]="32" /></span>
      } @else {
        <img [src]="image()" alt="" class="h-36 w-36 object-contain" />
      }
      <h3 class="text-[20px] font-bold leading-8 text-primary-700">{{ title() }}</h3>
      @if (text()) { <p class="max-w-md text-paragraph2 text-muted">{{ text() }}</p> }
      <div class="mt-2 flex flex-wrap justify-center gap-3"><ng-content /></div>
    </div>
  `,
})
export class DsEmptyStateComponent {
  title = input('لا توجد بيانات');
  text = input('');
  icon = input<IconName | null>(null);
  image = input('assets/design/illustrations/charity-box.png');
}

/**
 * Skeleton placeholder with shimmer.
 *   <app-skeleton class="h-6 w-40" />  (sizes via classes)   <app-skeleton shape="circle" class="h-20 w-20" />
 *   <app-skeleton variant="meetup-card" />  ready-made card skeleton
 */
@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'hostClass()', 'aria-hidden': 'true' },
  template: `
    @if (variant() === 'meetup-card') {
      <div class="overflow-hidden rounded-3xl border-[0.67px] border-line-card bg-white">
        <div class="relative h-[220px] overflow-hidden bg-primary-50"><span class="ds-shimmer"></span></div>
        <div class="space-y-3 p-5">
          @for (w of ['60%', '85%', '40%']; track w) {
            <div class="relative h-4 overflow-hidden rounded bg-primary-50" [style.width]="w"><span class="ds-shimmer"></span></div>
          }
          <div class="grid grid-cols-3 gap-2 pt-2">
            @for (n of [1, 2, 3]; track n) { <div class="relative h-12 overflow-hidden rounded-10 bg-primary-50"><span class="ds-shimmer"></span></div> }
          </div>
        </div>
      </div>
    } @else if (variant() === 'list') {
      @for (n of rowsArr(); track n) {
        <div class="mb-3 flex items-center gap-3 rounded-2xl bg-white p-4">
          <div class="relative h-10 w-10 overflow-hidden rounded-full bg-primary-50"><span class="ds-shimmer"></span></div>
          <div class="flex-1 space-y-2">
            <div class="relative h-3.5 w-1/3 overflow-hidden rounded bg-primary-50"><span class="ds-shimmer"></span></div>
            <div class="relative h-3 w-2/3 overflow-hidden rounded bg-primary-50"><span class="ds-shimmer"></span></div>
          </div>
        </div>
      }
    } @else {
      <span class="ds-shimmer"></span>
    }
  `,
  styles: [
    `.ds-shimmer{position:absolute;inset:0;transform:translateX(100%);background:linear-gradient(90deg,transparent,rgba(255,255,255,.65),transparent);animation:ds-shimmer 1.4s infinite}
     @keyframes ds-shimmer{100%{transform:translateX(-100%)}}`,
  ],
})
export class SkeletonComponent {
  variant = input<'block' | 'meetup-card' | 'list'>('block');
  shape = input<'rect' | 'circle' | 'text'>('rect');
  rows = input(3);
  rowsArr = computed(() => Array.from({ length: this.rows() }, (_, i) => i));
  hostClass = computed(() => {
    if (this.variant() !== 'block') return 'block';
    const shape = this.shape() === 'circle' ? 'rounded-full' : this.shape() === 'text' ? 'rounded h-4' : 'rounded-xl';
    return `relative block overflow-hidden bg-primary-50 ${shape}`;
  });
}

/**
 * Progress bar (profile completion 70%, dashboard referral sources).
 *   <app-progress-bar [value]="70" label="اكتمال الملف الشخصي" showValue />
 *   <app-progress-bar [value]="28" tone="mid" size="sm" />
 */
@Component({
  selector: 'app-progress-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (label() || showValue()) {
      <div class="mb-1.5 flex items-center justify-between text-[12px] font-bold text-ink">
        <span>{{ label() }}</span>
        @if (showValue()) { <span dir="ltr">{{ clamped() }}%</span> }
      </div>
    }
    <div class="w-full overflow-hidden rounded-full bg-card" [class]="size() === 'sm' ? 'h-1.5' : 'h-2.5'"
      role="progressbar" [attr.aria-valuenow]="clamped()" aria-valuemin="0" aria-valuemax="100" [attr.aria-label]="label() || null">
      <div class="h-full rounded-full transition-[width] duration-500" [class]="barClass()" [style.width.%]="clamped()"></div>
    </div>
  `,
})
export class ProgressBarComponent {
  value = input(0);
  label = input('');
  showValue = input(false, { transform: booleanAttribute });
  size = input<'sm' | 'md'>('md');
  /** dark = #37624D, mid = #4A8266, gold = #C4B76E, light = #D8D2B5 (dash-home referral bars) */
  tone = input<'dark' | 'mid' | 'gold' | 'light' | 'brand'>('dark');
  clamped = computed(() => Math.max(0, Math.min(100, Math.round(this.value() ?? 0))));
  barClass = computed(
    () => ({ dark: 'bg-primary-700', mid: 'bg-primary-600', gold: 'bg-secondary-400', light: 'bg-[#D8D2B5]', brand: 'bg-brand' })[this.tone()],
  );
}

// ─── Pagination ──────────────────────────────────────────────────────────────

/**
 * Pagination (page numbers with ellipsis). Hidden when there is a single page.
 *   <app-ds-pagination [page]="p.page" [totalPages]="p.total_pages" (pageChange)="load($event)" />
 */
@Component({
  selector: 'app-ds-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    @if (totalPages() > 1) {
      <nav class="flex items-center justify-center gap-2" aria-label="الصفحات">
        <button type="button" class="grid h-10 w-10 place-items-center rounded-full border-[0.67px] border-primary-700/30 text-primary-700 transition hover:bg-primary-50 disabled:opacity-30"
          [disabled]="page() <= 1" (click)="go(page() - 1)" aria-label="الصفحة السابقة">
          <app-icon name="chevron-right" [size]="18" />
        </button>
        @for (p of pages(); track $index) {
          @if (p === null) {
            <span class="px-1 text-muted">…</span>
          } @else {
            <button type="button" class="h-10 min-w-10 rounded-full px-3 text-[15px] font-bold transition"
              [class]="p === page() ? 'bg-primary-700 text-page shadow-tab' : 'text-primary-700 hover:bg-primary-50'"
              [attr.aria-current]="p === page() ? 'page' : null" (click)="go(p)">{{ p }}</button>
          }
        }
        <button type="button" class="grid h-10 w-10 place-items-center rounded-full border-[0.67px] border-primary-700/30 text-primary-700 transition hover:bg-primary-50 disabled:opacity-30"
          [disabled]="page() >= totalPages()" (click)="go(page() + 1)" aria-label="الصفحة التالية">
          <app-icon name="chevron-left" [size]="18" />
        </button>
      </nav>
    }
  `,
})
export class DsPaginationComponent {
  page = input(1);
  totalPages = input(1);
  pageChange = output<number>();
  pages = computed<(number | null)[]>(() => {
    const total = this.totalPages();
    const cur = this.page();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const set = new Set([1, total, cur - 1, cur, cur + 1].filter(n => n >= 1 && n <= total));
    const sorted = [...set].sort((a, b) => a - b);
    const out: (number | null)[] = [];
    sorted.forEach((n, i) => {
      if (i && n - sorted[i - 1] > 1) out.push(null);
      out.push(n);
    });
    return out;
  });
  go(p: number): void {
    if (p >= 1 && p <= this.totalPages() && p !== this.page()) this.pageChange.emit(p);
  }
}
