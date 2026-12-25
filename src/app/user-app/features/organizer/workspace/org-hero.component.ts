import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { User } from '../../../../libs/models/api.models';
import { mediaUrl } from '../../../../libs/utils/format';
import { AvatarComponent } from '../../../../libs/ui/design';
import { profileCompletion } from './organizer-utils';

/**
 * ProfileHero of the organizer workspace (org-1/2/3 desktop, org-t1 tablet, org-m1 mobile).
 * The "عدل دليل المتطوع" pill opens the Frame 317 popover (edit WhatsApp link / edit volunteer guide).
 */
@Component({
  selector: 'app-org-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, AvatarComponent],
  host: { class: 'block', '(document:click)': 'onDocClick($event)', '(document:keydown.escape)': 'menuOpen.set(false)' },
  template: `
    <section
      class="flex flex-col-reverse items-center gap-[30px] rounded-[26px] border-[0.67px] border-primary-700/[.18] px-3 py-[34px] shadow-[0_4px_12px_rgba(37,65,51,0.08)] md:flex-row-reverse md:items-center md:justify-between md:px-[38px]
             bg-[linear-gradient(336deg,rgba(125,181,153,0.4)_20%,rgba(239,246,242,0.4)_50%,rgba(239,246,242,0.4)_99%)] md:bg-[linear-gradient(90deg,rgba(125,181,153,0.4)_26%,rgba(239,246,242,0.4)_50%,rgba(239,246,242,0.4)_99%)]"
      aria-label="الملف الشخصي للمنظم">
      <!-- guide note + menu (left on desktop, bottom on mobile) -->
      <div class="relative flex w-full flex-col items-center gap-3 md:w-[331px] md:shrink md:items-end">
        <p class="w-full rounded-xl bg-page px-[18px] py-[14px] text-center text-[13px] font-bold leading-5 text-primary-700 shadow-[4px_0_0_#D2AE5B] md:text-start md:text-[16px] md:leading-6">
          كل مشاركة تقرّبك من مهارة جديدة وشهادة أثر موثّقة.
        </p>
        <button type="button" class="inline-flex items-center gap-[7px] rounded-full border-[0.67px] border-primary-700/20 bg-page px-[15px] py-[7px] text-[13px] font-bold leading-5 text-primary-700 transition hover:bg-white"
          aria-haspopup="menu" [attr.aria-expanded]="menuOpen()" (click)="toggleMenu($event)">
          <span aria-hidden="true">📋</span>
          <span>عدل دليل المتطوع</span>
          <span class="opacity-60" aria-hidden="true">←</span>
        </button>

        @if (menuOpen()) {
          <!-- Frame 317 -->
          <div role="menu" class="absolute top-full z-40 mt-2 flex w-[260px] flex-col items-center gap-[11px] rounded-xl border-[0.67px] border-line bg-white px-4 py-5 shadow-dropdown animate-fade-in md:end-0">
            <button type="button" role="menuitem" class="inline-flex items-center gap-2 rounded-lg py-[5px] text-[11px] leading-4 text-primary-600 hover:underline" (click)="pick('whatsapp')">
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
                <path d="M6.25 8.125a3.125 3.125 0 0 0 4.713.338l1.875-1.875A3.125 3.125 0 0 0 8.419 2.17l-1.075 1.069" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" />
                <path d="M8.75 6.875a3.125 3.125 0 0 0-4.713-.338L2.162 8.412a3.125 3.125 0 0 0 4.42 4.419l1.068-1.069" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              تعديل رابط الواتساب العام
            </button>
            <button type="button" role="menuitem" class="ds-btn-secondary inline-flex h-11 items-center gap-2 rounded-10 px-4 text-[16px] leading-6 text-success" (click)="pick('guide')">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M10 16.667h7.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                <path d="M13.75 2.916a1.768 1.768 0 0 1 2.5 2.5L5.833 15.834l-3.333.833.833-3.333L13.75 2.916Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              تعديل دليل المتطوع
            </button>
          </div>
        }
      </div>

      <!-- greeting + avatar (right on desktop, top on mobile) -->
      <div class="flex flex-col-reverse items-center gap-[22px] md:flex-row-reverse md:items-center">
        <div class="flex flex-col items-center gap-3 text-center md:items-start md:text-start">
          <h1 class="text-[26px] font-bold leading-[39px] text-primary-700 md:text-[27px] md:leading-[40px] lg:text-[34px] lg:leading-[51px]">
            <span class="lg:hidden">أهلاً بيك، </span><span class="hidden lg:inline">أهلا بيك، </span>{{ user()?.name || '' }}
          </h1>
          <p class="text-[16px] font-medium leading-6 text-[#60766B]">{{ subtitle() }}</p>
          @if (completion() < 100) {
            <a routerLink="/profile/edit" class="border-b border-primary-700 text-[12px] font-bold leading-6 text-primary-700 hover:text-primary-600 md:text-[16px]">
              من فضلك أكمل ملفك الشخصي {{ completion() }}%
            </a>
          } @else {
            <a routerLink="/profile/edit" class="border-b border-primary-700 text-[12px] font-bold leading-6 text-primary-700 hover:text-primary-600 md:text-[16px]">تعديل الملف الشخصي</a>
          }
        </div>
        <div class="relative shrink-0">
          <app-avatar [src]="avatar()" [name]="user()?.name" [size]="96" class="block rounded-full border-[4.67px] border-primary-50" />
          <span class="absolute bottom-[5px] right-[6px] h-[18px] w-[18px] rounded-full border-[2.67px] border-page bg-success-dot" aria-hidden="true"></span>
        </div>
      </div>
    </section>
  `,
})
export class OrgHeroComponent {
  private host = inject(ElementRef<HTMLElement>);
  user = input<User | null>(null);
  editGuide = output<void>();
  editWhatsapp = output<void>();

  menuOpen = signal(false);

  avatar = computed(() => {
    const u = this.user();
    return u?.profilePicture?.url ? mediaUrl(u.profilePicture, '') : null;
  });
  completion = computed(() => profileCompletion(this.user()));
  subtitle = computed(() => {
    const u = this.user();
    const role = u?.role === 'admin' ? 'مدير المنصة' : 'منظم تجمعات';
    return [role, u?.governorate].filter(Boolean).join(' · ');
  });

  toggleMenu(e: MouseEvent): void {
    e.stopPropagation();
    this.menuOpen.update(v => !v);
  }

  pick(which: 'guide' | 'whatsapp'): void {
    this.menuOpen.set(false);
    which === 'guide' ? this.editGuide.emit() : this.editWhatsapp.emit();
  }

  onDocClick(e: MouseEvent): void {
    if (this.menuOpen() && !this.host.nativeElement.contains(e.target as Node)) this.menuOpen.set(false);
  }
}
