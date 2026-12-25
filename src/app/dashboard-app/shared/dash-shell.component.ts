import { ChangeDetectionStrategy, Component, ElementRef, HostListener, inject, input, output, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { DS_ASSETS } from '../../libs/ui/design/assets';
import { IconComponent } from '../../libs/ui/design/icons/icon.component';
import { DashIconComponent } from './dash-icon.component';
import { DashIconName } from './dash-icons';
import { initials } from './dash-utils';

export interface DashNavItem {
  label: string;
  link: string;
  icon?: DashIconName;
  exact?: boolean;
  badge?: number | null;
}

/**
 * Dashboard frame for /admin and /kitchen (dash-home "Header"): white/92% blurred top bar with the logo,
 * pill navigation (active = bg-dash-nav-active), an overflow "المزيد" menu, and on the left the
 * search slot, the account menu and the bell slot. Collapses into a menu button under 1024px.
 */
@Component({
  selector: 'dash-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, DashIconComponent, IconComponent],
  template: `
    <div class="min-h-screen bg-dash-bg font-tajawal text-ink-dash" dir="rtl">
      <a href="#dash-main" class="sr-only focus:not-sr-only focus:fixed focus:right-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">تخطي إلى المحتوى</a>
      <header class="no-print sticky top-0 z-40 border-b border-[rgba(55,98,77,0.06)] bg-white/[0.92] shadow-[0_2px_16px_rgba(55,98,77,0.06)] backdrop-blur-[32px]">
        <div class="mx-auto flex h-[58px] max-w-[1680px] items-center justify-between gap-3 px-4 sm:px-5">
          <!-- logo (right) -->
          <a [routerLink]="homeLink()" class="flex shrink-0 items-center" [attr.aria-label]="areaLabel()">
            <img [src]="logo" alt="مطعمون" class="h-[38px] w-[57px] object-contain" />
          </a>

          <!-- navigation -->
          <nav class="hidden min-w-0 items-center gap-0.5 lg:flex" [attr.aria-label]="areaLabel()">
            @for (item of nav(); track item.link) {
              <a [routerLink]="item.link" routerLinkActive #rla="routerLinkActive" [routerLinkActiveOptions]="{ exact: !!item.exact }"
                [attr.aria-current]="rla.isActive ? 'page' : null"
                class="flex h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[40px] px-3.5 text-[13px] leading-5 transition xl:px-3.5"
                [class]="rla.isActive ? 'bg-dash-nav-active font-bold text-white shadow-[0_4px_12px_rgba(55,98,77,0.22)]' : 'font-medium text-primary-600 hover:bg-primary-50'">
                @if (item.icon) { <dash-icon [name]="item.icon" [size]="16" [class.opacity-60]="!rla.isActive" /> }
                <span>{{ item.label }}</span>
                @if (item.badge) { <span class="rounded-full bg-secondary-400 px-1.5 text-[10px] font-bold leading-4 text-ink">{{ item.badge }}</span> }
              </a>
            }
            @if (more().length) {
              <div class="relative" #moreBox>
                <button type="button" (click)="toggle('more')" [attr.aria-expanded]="menu() === 'more'" aria-haspopup="menu"
                  class="flex h-[34px] items-center gap-1.5 rounded-[40px] px-3.5 text-[13px] font-medium leading-5 text-primary-600 transition hover:bg-primary-50"
                  [class.!bg-primary-50]="moreActive()">
                  <span>المزيد</span>
                  @if (moreBadge()) { <span class="rounded-full bg-secondary-400 px-1.5 text-[10px] font-bold leading-4 text-ink">{{ moreBadge() }}</span> }
                  <dash-icon name="chevron-down" [size]="12" class="transition" [class.rotate-180]="menu() === 'more'" />
                </button>
                @if (menu() === 'more') {
                  <div role="menu" class="absolute left-1/2 top-[calc(100%+8px)] z-50 w-60 -translate-x-1/2 overflow-hidden rounded-2xl border border-[rgba(55,98,77,0.09)] bg-white py-1.5 shadow-dropdown animate-fade-in">
                    @for (item of more(); track item.link) {
                      <a role="menuitem" [routerLink]="item.link" routerLinkActive="!bg-primary-50 !font-bold" (click)="menu.set(null)"
                        class="flex items-center justify-between px-4 py-2.5 text-[13px] font-medium text-ink-dash hover:bg-primary-50">
                        <span>{{ item.label }}</span>
                        @if (item.badge) { <span class="rounded-full bg-secondary-400 px-1.5 text-[10px] font-bold leading-4 text-ink">{{ item.badge }}</span> }
                      </a>
                    }
                  </div>
                }
              </div>
            }
          </nav>

          <!-- left group: search · account · bell -->
          <div class="flex min-w-0 items-center gap-2" dir="rtl">
            <ng-content select="[shellSearch]" />
            <div class="relative">
              <button type="button" (click)="toggle('account')" [attr.aria-expanded]="menu() === 'account'" aria-haspopup="menu"
                class="flex h-8 items-center gap-2 rounded-xl transition hover:opacity-90" [attr.aria-label]="'حساب ' + userName()">
                <span class="hidden max-w-[9rem] truncate text-[12px] font-bold leading-[14px] text-ink-dash sm:block">{{ userName() }}</span>
                @if (userImage()) {
                  <img [src]="userImage()" alt="" class="h-8 w-8 rounded-xl border-2 border-[#DDEEE6] object-cover" />
                } @else {
                  <span class="grid h-8 w-8 place-items-center rounded-xl border-2 border-[#DDEEE6] bg-dash-nav-active text-[11px] font-bold text-white">{{ letters() }}</span>
                }
              </button>
              @if (menu() === 'account') {
                <div role="menu" class="absolute left-0 top-[calc(100%+8px)] z-50 w-56 overflow-hidden rounded-2xl border border-[rgba(55,98,77,0.09)] bg-white py-1.5 shadow-dropdown animate-fade-in">
                  <div class="border-b border-[rgba(55,98,77,0.09)] px-4 pb-2 pt-1">
                    <p class="truncate text-[13px] font-bold text-ink-dash">{{ userName() }}</p>
                    @if (userEmail()) { <p class="truncate text-[11px] text-[#7A9E8A]" dir="ltr">{{ userEmail() }}</p> }
                  </div>
                  @if (profileLink()) {
                    <a role="menuitem" [routerLink]="profileLink()" (click)="menu.set(null)" class="flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium text-ink-dash hover:bg-primary-50">
                      <dash-icon name="user" [size]="16" /> الملف الشخصي
                    </a>
                  }
                  <a role="menuitem" routerLink="/home" class="flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium text-ink-dash hover:bg-primary-50">
                    <app-icon name="globe" [size]="16" /> العودة للموقع
                  </a>
                  <button type="button" role="menuitem" (click)="menu.set(null); logout.emit()" class="flex w-full items-center gap-2 px-4 py-2.5 text-start text-[13px] font-medium text-[#E53935] hover:bg-[#FEF2F2]">
                    <app-icon name="logout" [size]="16" /> تسجيل الخروج
                  </button>
                </div>
              }
            </div>
            <ng-content select="[shellBell]" />
            <button type="button" class="grid h-8 w-8 place-items-center rounded-xl bg-primary-50 text-primary-700 lg:hidden" (click)="toggle('mobile')"
              [attr.aria-expanded]="menu() === 'mobile'" aria-label="القائمة">
              <app-icon [name]="menu() === 'mobile' ? 'x-mark' : 'menu'" [size]="18" />
            </button>
          </div>
        </div>

        <!-- tablet / mobile menu -->
        @if (menu() === 'mobile') {
          <nav class="border-t border-[rgba(55,98,77,0.06)] bg-white px-4 pb-4 pt-2 lg:hidden animate-fade-in" [attr.aria-label]="areaLabel()">
            <ng-content select="[shellMobileSearch]" />
            <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              @for (item of allItems(); track item.link) {
                <a [routerLink]="item.link" routerLinkActive #r="routerLinkActive" [routerLinkActiveOptions]="{ exact: !!item.exact }"
                  class="flex h-10 items-center gap-2 rounded-[14px] px-3 text-[13px]"
                  [class]="r.isActive ? 'bg-dash-nav-active font-bold text-white' : 'bg-[#F7F4EA] font-medium text-primary-700'">
                  @if (item.icon) { <dash-icon [name]="item.icon" [size]="16" /> }
                  <span class="truncate">{{ item.label }}</span>
                  @if (item.badge) { <span class="ms-auto rounded-full bg-secondary-400 px-1.5 text-[10px] font-bold leading-4 text-ink">{{ item.badge }}</span> }
                </a>
              }
            </div>
          </nav>
        }
      </header>

      <main id="dash-main" class="mx-auto max-w-[1680px] px-4 pb-10 pt-6 sm:px-5">
        <ng-content />
      </main>
    </div>
  `,
})
export class DashShellComponent {
  private host = inject(ElementRef<HTMLElement>);
  nav = input.required<DashNavItem[]>();
  more = input<DashNavItem[]>([]);
  userName = input('');
  userEmail = input('');
  userImage = input<string | null>(null);
  profileLink = input<string | null>(null);
  homeLink = input('/');
  areaLabel = input('لوحة التحكم');
  logout = output<void>();

  readonly logo = DS_ASSETS.logo;
  menu = signal<'more' | 'account' | 'mobile' | null>(null);
  private url = signal('');

  constructor() {
    const router = inject(Router);
    this.url.set(router.url);
    router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(e => {
      this.url.set((e as NavigationEnd).urlAfterRedirects);
      this.menu.set(null);
    });
  }

  letters(): string {
    return initials(this.userName());
  }

  allItems(): DashNavItem[] {
    return [...this.nav(), ...this.more()];
  }

  moreActive(): boolean {
    const u = this.url().split('?')[0];
    return this.more().some(i => u === i.link || u.startsWith(i.link + '/'));
  }

  moreBadge(): number {
    return this.more().reduce((a, i) => a + (i.badge ?? 0), 0);
  }

  toggle(m: 'more' | 'account' | 'mobile'): void {
    this.menu.set(this.menu() === m ? null : m);
  }

  @HostListener('document:click', ['$event'])
  onDoc(e: MouseEvent): void {
    const m = this.menu();
    if (!m || m === 'mobile') return;
    const header = this.host.nativeElement.querySelector('header');
    const t = e.target as HTMLElement;
    // close when clicking outside the open dropdown's trigger area
    if (!header?.contains(t) || !t.closest('[aria-haspopup="menu"], [role="menu"]')) this.menu.set(null);
  }

  @HostListener('document:keydown.escape')
  onEsc(): void {
    this.menu.set(null);
  }
}
