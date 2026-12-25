import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, inject, input } from '@angular/core';

export type ButtonVariant =
  | 'primary' // kit PRIMARY BTN: #37624D → hover #4A8266 → pressed #EFF6F2 + 0.8px border; inactive 30%/40%
  | 'secondary' // kit secondary btn: gradient border
  | 'story' // kit story btn: outline on dark green cards ("اعرف القصة")
  | 'outline' // dialogs "تراجع"/"إلغاء", card secondary actions
  | 'soft' // light green fill (#EFF6F2), e.g. "الاتجاهات", filters
  | 'link' // text button (kit "التسجيل" / "نسيت كلمة المرور")
  | 'success' // #4A8266 positive confirm (org-d8 "نعم، نشر الآن")
  | 'danger' // #A7554E confirm destructive action
  | 'danger-outline' // "إلغاء الحجز" (vol-1)
  | 'auth' // auth screens: gradient #37624D→#264D3A with shadow
  | 'gold'; // dashboard "عرض التفاصيل" (#C4B76E)
export type ButtonSize = 'lg' | 'md' | 'sm' | 'xs';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-primary-700 text-page hover:bg-primary-600 active:bg-primary-50 active:text-primary-700 active:shadow-[0_0_0_0.8px_#37624D] ' +
    'disabled:bg-primary-700/30 disabled:opacity-40 aria-disabled:bg-primary-700/30 aria-disabled:opacity-40',
  secondary: 'ds-btn-secondary disabled:opacity-40 aria-disabled:opacity-40',
  story: 'ds-btn-story !rounded-2xl !font-medium disabled:opacity-40',
  outline:
    'border-[0.67px] border-primary-300 bg-transparent text-ink hover:bg-primary-50 active:bg-primary-100 disabled:opacity-40 aria-disabled:opacity-40',
  soft: 'border-[0.67px] border-primary-700/20 bg-primary-50 text-primary-700 hover:bg-primary-100 active:bg-primary-200 disabled:opacity-40',
  link: 'ds-link !min-h-0 !px-0 !py-0 bg-transparent font-medium disabled:opacity-40',
  success: 'bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800 disabled:opacity-40 aria-disabled:opacity-40',
  danger: 'bg-danger text-white hover:bg-[#954A44] active:bg-[#83413B] disabled:opacity-40 aria-disabled:opacity-40',
  'danger-outline': 'border-[0.67px] border-danger/30 bg-[#FDF6F4] text-danger hover:bg-danger-soft disabled:opacity-40',
  auth: 'bg-auth-btn text-[#FDFBF7] shadow-btn-auth hover:brightness-110 active:brightness-95 disabled:opacity-50',
  gold: 'bg-secondary-400 text-ink hover:bg-secondary-300 disabled:opacity-40',
};

const SIZES: Record<ButtonSize, string> = {
  lg: 'min-h-12 px-4 py-2.5 text-btn rounded-10', // 48px, Tajawal 700 20px (kit size)
  md: 'min-h-11 px-4 py-2.5 text-btn rounded-10', // 44px (home / tablet)
  sm: 'min-h-10 px-4 py-2 text-label rounded-10', // 40px, 16px bold (cards, dialogs)
  xs: 'min-h-8 px-3 py-1.5 text-[13px] font-bold leading-5 rounded-lg', // dashboards / dense rows
};

/**
 * Design-system button. Works on <button> and <a>.
 *   <button appBtn>انضم كمتطوع</button>
 *   <button appBtn="secondary" size="md">اطعم الآن</button>
 *   <a appBtn="story" routerLink="/blogs/1">اعرف القصة <app-icon name="arrow-left-long" [size]="20" /></a>
 *   <button appBtn [loading]="saving()" [disabled]="form.invalid">حفظ</button>
 *   <button appBtn="primary" shape="pill" block>…</button>
 */
@Component({
  selector: 'button[appBtn], a[appBtn]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <span class="inline-block h-[1em] w-[1em] animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true"></span>
    }
    <span class="ds-btn-label inline-flex items-center justify-center gap-2"><ng-content /></span>
  `,
  host: {
    '[class]': 'classes()',
    '[attr.aria-busy]': 'loading() || null',
    '[attr.aria-disabled]': 'disabled() || loading() ? "true" : null',
    '[attr.disabled]': 'isButton && (disabled() || loading()) ? "" : null',
    '[attr.tabindex]': '!isButton && disabled() ? -1 : null',
  },
})
export class ButtonComponent {
  variant = input<ButtonVariant, ButtonVariant | ''>('primary', {
    alias: 'appBtn',
    transform: (v: ButtonVariant | '') => v || 'primary',
  });
  size = input<ButtonSize>('lg');
  shape = input<'default' | 'pill'>('default');
  block = input(false, { transform: booleanAttribute });
  loading = input(false, { transform: booleanAttribute });
  disabled = input(false, { transform: booleanAttribute });
  /** true on <button>, false on <a> (anchors get aria-disabled + tabindex=-1 instead of disabled). */
  readonly isButton = (inject(ElementRef).nativeElement as HTMLElement).tagName === 'BUTTON';

  classes = computed(() =>
    [
      'inline-flex items-center justify-center gap-2 whitespace-nowrap select-none text-center font-tajawal transition-[background-color,color,box-shadow,border-color] duration-150',
      'disabled:cursor-not-allowed aria-disabled:cursor-not-allowed aria-disabled:pointer-events-none',
      SIZES[this.size()],
      VARIANTS[this.variant()],
      this.shape() === 'pill' ? '!rounded-[28px]' : '',
      this.block() ? 'w-full' : '',
      this.loading() ? 'pointer-events-none' : '',
    ].join(' '),
  );
}
