import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, booleanAttribute, computed, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, interval } from 'rxjs';
import { AppNotification } from '../../../models/api.models';
import { AuthService } from '../../../services/api/auth.service';
import { NotificationsService } from '../../../services/api/community.services';
import { KitchenPortalService } from '../../../services/api/kitchen-portal.service';
import { SessionService } from '../../../services/session.service';
import { timeAgo } from '../../../utils/arabic-dates';
import { mediaUrl } from '../../../utils/format';
import { DS_ASSETS, QURAN_VERSE, SITE_NAV } from '../assets';
import { ButtonComponent } from '../buttons/button.component';
import { AvatarComponent } from '../display/display.components';
import { IconComponent } from '../icons/icon.component';

/**
 * Public site header (kit-nav / home / meetups frames): logo, centred nav with gradient active state,
 * guest login button or bell + avatar menu, responsive menu for tablet/mobile and the Qur'an verse line.
 *   <app-site-header />              (used by UserLayoutComponent)
 *   <app-site-header [verse]="false" />
 * Not fixed: it scrolls with the page like the design.
 */
@Component({
  selector: 'app-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, ButtonComponent, AvatarComponent, IconComponent],
  host: { class: 'block bg-page', '(document:click)': 'onDocClick($event)', '(document:keydown.escape)': 'closeAll()' },
  template: `
    <header class="container-content relative px-4 md:px-8 lg:px-0">
      <div class="flex items-center justify-between gap-4 py-3 lg:py-0">
        <!-- logo (right) -->
        <a routerLink="/home" class="flex shrink-0 items-center gap-2" aria-label="مطعمون - الصفحة الرئيسية">
          <img [src]="assets.logo" alt="مطعمون" class="hidden h-[80px] w-auto lg:block" width="204" height="80" />
          <span class="flex items-center gap-2 lg:hidden">
            <img [src]="assets.heartLogo" alt="" class="h-[60px] w-[60px] md:h-10 md:w-10" />
            <span class="text-[40px] font-bold leading-[60px] text-primary-600 md:text-[32px] md:leading-[48px]">مطْعِمُون</span>
          </span>
        </a>

        <!-- desktop/tablet nav -->
        <nav class="hidden md:block" aria-label="القائمة الرئيسية">
          <ul class="flex items-center" [class]="session.isLoggedIn() ? 'gap-3 lg:gap-2' : 'gap-3 lg:gap-4'">
            @for (item of nav; track item.path) {
              <li>
                <a [routerLink]="item.path" routerLinkActive="ds-nav-active" [routerLinkActiveOptions]="{ exact: item.exact }" #rla="routerLinkActive"
                  [attr.aria-current]="rla.isActive ? 'page' : null"
                  class="ds-nav-link relative flex h-[76px] items-center px-2.5 text-[16px] font-bold leading-6 text-primary-700 transition-colors hover:text-[#7DB599] lg:text-nav">
                  <span class="ds-nav-label">{{ item.label }}</span>
                </a>
              </li>
            }
          </ul>
        </nav>

        <!-- actions (left) -->
        <div class="flex items-center gap-4">
          @if (session.isLoggedIn()) {
            @if (session.isUser()) {
              <div class="relative" data-menu="bell">
                <button type="button" class="relative grid h-10 w-10 place-items-center rounded-full text-primary-700 transition hover:bg-primary-50"
                  [attr.aria-label]="'الإشعارات' + (notifications.unreadCount() ? ' (' + notifications.unreadCount() + ' غير مقروءة)' : '')"
                  aria-haspopup="true" [attr.aria-expanded]="bellOpen()" (click)="toggleBell()">
                  <app-icon name="bell" [size]="24" />
                  @if (notifications.unreadCount() > 0) {
                    <span class="absolute -top-0.5 end-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger-alert px-1 text-[10px] font-bold leading-none text-white ring-2 ring-page">
                      {{ notifications.unreadCount() > 9 ? '9+' : notifications.unreadCount() }}
                    </span>
                  }
                </button>
                @if (bellOpen()) {
                  <div class="absolute end-0 top-full z-50 mt-2 w-[min(340px,calc(100vw-32px))] overflow-hidden rounded-xl bg-[#F4F6F5] shadow-dropdown animate-fade-in max-md:-end-14" role="dialog" aria-label="الإشعارات">
                    <div class="flex items-center justify-between border-b border-line px-4 py-3">
                      <p class="text-label text-primary-700">الإشعارات</p>
                      @if (notifications.unreadCount() > 0) {
                        <button type="button" class="text-[12px] font-medium text-primary-600 hover:underline" (click)="readAll()">تحديد الكل كمقروء</button>
                      }
                    </div>
                    <ul class="scrollbar-thin max-h-[360px] overflow-y-auto p-1.5">
                      @for (n of notifications.items(); track n._id) {
                        <li>
                          <button type="button" class="flex w-full items-start gap-2.5 rounded-10 px-2.5 py-2 text-right transition hover:bg-white" (click)="openNotification(n)">
                            <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full" [class]="n.read ? 'bg-transparent' : 'bg-primary-600'"></span>
                            <span class="min-w-0 flex-1">
                              <span class="block text-[14px] leading-5 text-ink" [class.font-bold]="!n.read">{{ n.title }}</span>
                              @if (n.body) { <span class="line-clamp-2 block text-[12px] leading-[18px] text-muted">{{ n.body }}</span> }
                              <span class="block pt-0.5 text-[11px] text-primary-500">{{ ago(n.createdAt) }}</span>
                            </span>
                          </button>
                        </li>
                      } @empty {
                        <li class="flex flex-col items-center gap-2 px-4 py-8 text-center text-[13px] text-muted">
                          <app-icon name="bell" [size]="28" class="text-primary-300" /> لا توجد إشعارات بعد
                        </li>
                      }
                    </ul>
                  </div>
                }
              </div>
            }

            <div class="relative" data-menu="profile">
              <button type="button" class="relative block rounded-full focus-visible:ring-[3px] focus-visible:ring-primary-200" aria-haspopup="menu"
                [attr.aria-expanded]="profileOpen()" aria-label="قائمة الحساب" (click)="toggleProfile()">
                <app-avatar [src]="avatarUrl()" [name]="displayName()" [size]="avatarSize()" class="rounded-full border-[3px] border-page lg:border-[5px]" />
                <app-icon name="avatar-chevron" [size]="24" class="absolute -bottom-1.5 left-1/2 -translate-x-1/2 transition-transform" [class.rotate-180]="profileOpen()" />
              </button>
              @if (profileOpen()) {
                <div role="menu" class="absolute end-0 top-full z-50 mt-3 w-[235px] rounded-xl bg-[#F4F6F5] p-1.5 shadow-[0_2px_3px_1px_rgba(55,98,77,0.3),0_2px_2px_rgba(55,98,77,0.3)] animate-fade-in">
                  @if (session.isKitchen()) {
                    <a role="menuitem" routerLink="/kitchen" class="ds-menu-row">
                      <span class="flex-1">لوحة المطبخ</span><app-avatar [src]="avatarUrl()" [name]="displayName()" [size]="32" />
                    </a>
                  } @else {
                    <a role="menuitem" routerLink="/profile" class="ds-menu-row">
                      <span class="flex-1">الصفحة الشخصية</span><app-avatar [src]="avatarUrl()" [name]="displayName()" [size]="32" />
                    </a>
                    @if (session.hasRole('campaignOwner', 'admin')) {
                      <a role="menuitem" routerLink="/organizer/meetups/new" class="ds-menu-row">
                        <span class="flex-1">إنشاء تجمع</span><app-icon name="plus" [size]="24" />
                      </a>
                    }
                    @if (session.hasRole('contentCreator', 'admin')) {
                      <a role="menuitem" routerLink="/studio/blogs/new" class="ds-menu-row">
                        <span class="flex-1">كتابة مقال</span><app-icon name="pencil" [size]="24" />
                      </a>
                    }
                    @if (session.isAdmin()) {
                      <a role="menuitem" routerLink="/admin" class="ds-menu-row">
                        <span class="flex-1">لوحة الإدارة</span><app-icon name="cog" [size]="24" />
                      </a>
                    }
                  }
                  <div class="mx-2.5 my-1 h-px bg-line"></div>
                  <button role="menuitem" type="button" class="ds-menu-row w-full" (click)="logout()">
                    <span class="flex-1 text-right">تسجيل خروج</span><app-icon name="logout" [size]="24" />
                  </button>
                </div>
              }
            </div>
          } @else {
            <a appBtn routerLink="/auth/login" class="hidden w-[280px] md:inline-flex max-lg:!min-h-[44px]">تسجيل الدخول</a>
          }

          <!-- mobile menu toggle -->
          <div class="relative md:hidden" data-menu="mobile">
            <button type="button" class="grid h-10 w-10 place-items-center rounded-lg text-primary-700 hover:bg-primary-50" aria-label="القائمة"
              aria-controls="ds-mobile-menu" [attr.aria-expanded]="mobileOpen()" (click)="toggleMobile()">
              <app-icon [name]="mobileOpen() ? 'x-mark' : 'menu'" [size]="24" />
            </button>
            @if (mobileOpen()) {
              <nav id="ds-mobile-menu" aria-label="القائمة الرئيسية"
                class="absolute end-0 top-full z-50 mt-2 flex w-[200px] flex-col gap-2 rounded-xl bg-page px-2.5 pb-5 pt-2.5 shadow-dropdown animate-fade-in">
                @for (item of nav; track item.path) {
                  <a [routerLink]="item.path" routerLinkActive="ds-nav-active" [routerLinkActiveOptions]="{ exact: item.exact }"
                    class="ds-nav-link relative flex h-[60px] items-center justify-center rounded-10 text-[16px] font-bold text-primary-700 hover:bg-primary-50">
                    <span class="ds-nav-label">{{ item.label }}</span>
                  </a>
                }
                @if (!session.isLoggedIn()) {
                  <a appBtn size="md" routerLink="/auth/login" class="!text-[16px]">تسجيل الدخول</a>
                }
              </nav>
            }
          </div>
        </div>
      </div>
    </header>

    @if (verse()) {
      <p class="container-content px-4 py-3 text-center text-[20px] font-bold leading-[36px] text-primary-700 md:text-[32px] md:leading-[48px] lg:py-3">{{ quran }}</p>
    }
  `,
  styles: [
    `
      .ds-nav-active .ds-nav-label {
        background-image: var(--brand-gradient);
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
      }
      .ds-nav-active::after {
        content: '';
        position: absolute;
        bottom: 12px;
        left: 50%;
        transform: translateX(-50%);
        width: min(80px, 80%);
        height: 3px;
        border-radius: 50px;
        background-image: var(--brand-gradient);
      }
      .ds-menu-row {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 10px;
        border-radius: 10px;
        font-size: 16px;
        line-height: 24px;
        font-weight: 700;
        color: #37624d;
        transition: background-color 0.15s;
      }
      .ds-menu-row:hover,
      .ds-menu-row:focus-visible {
        background: #fff;
        outline: none;
      }
    `,
  ],
})
export class SiteHeaderComponent {
  readonly session = inject(SessionService);
  readonly notifications = inject(NotificationsService);
  private auth = inject(AuthService);
  private kitchenPortal = inject(KitchenPortalService);
  private router = inject(Router);
  private host = inject(ElementRef<HTMLElement>);

  verse = input(true, { transform: booleanAttribute });
  readonly nav = SITE_NAV;
  readonly assets = DS_ASSETS;
  readonly quran = QURAN_VERSE;

  bellOpen = signal(false);
  profileOpen = signal(false);
  mobileOpen = signal(false);
  private width = signal(typeof window === 'undefined' ? 1440 : window.innerWidth);

  displayName = computed(() =>
    this.session.isKitchen() ? this.session.kitchen()?.name_ar || this.session.kitchen()?.name_en || 'المطبخ' : this.session.user()?.name ?? '',
  );
  avatarUrl = computed(() => {
    const pic = this.session.isKitchen() ? this.session.kitchen()?.profilePicture : this.session.user()?.profilePicture;
    return pic?.url ? mediaUrl(pic) : null;
  });
  avatarSize = computed(() => (this.width() >= 1024 ? 80 : 60));

  constructor() {
    const destroy = inject(DestroyRef);
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed(destroy))
      .subscribe(() => this.closeAll());
    if (typeof window !== 'undefined') {
      const onResize = () => this.width.set(window.innerWidth);
      window.addEventListener('resize', onResize, { passive: true });
      destroy.onDestroy(() => window.removeEventListener('resize', onResize));
    }
    // unread badge: load on sign-in and refresh every 60 s
    effect(() => {
      if (this.session.isUser()) this.refreshNotifications();
      else this.notifications.reset();
    });
    interval(60_000)
      .pipe(takeUntilDestroyed(destroy))
      .subscribe(() => this.session.isUser() && document.visibilityState === 'visible' && this.refreshNotifications());
  }

  private refreshNotifications(): void {
    this.notifications.list({ page: 1, limit: 8 }).subscribe({ error: () => undefined });
  }

  ago(d: string): string {
    return timeAgo(d);
  }

  toggleBell(): void {
    const open = !this.bellOpen();
    this.closeAll();
    this.bellOpen.set(open);
    if (open) this.refreshNotifications();
  }
  toggleProfile(): void {
    const open = !this.profileOpen();
    this.closeAll();
    this.profileOpen.set(open);
  }
  toggleMobile(): void {
    const open = !this.mobileOpen();
    this.closeAll();
    this.mobileOpen.set(open);
  }
  closeAll(): void {
    this.bellOpen.set(false);
    this.profileOpen.set(false);
    this.mobileOpen.set(false);
  }

  onDocClick(e: Event): void {
    const target = e.target as HTMLElement;
    if (!this.host.nativeElement.contains(target) || !target.closest('[data-menu]')) this.closeAll();
  }

  readAll(): void {
    this.notifications.readAll().subscribe({ error: () => undefined });
  }

  openNotification(n: AppNotification): void {
    if (!n.read) this.notifications.read(n._id).subscribe({ error: () => undefined });
    this.closeAll();
    if (n.link) {
      if (/^https?:\/\//.test(n.link)) window.open(n.link, '_blank', 'noopener');
      else this.router.navigateByUrl(n.link);
    }
  }

  logout(): void {
    this.closeAll();
    if (this.session.isKitchen()) this.kitchenPortal.logout();
    else this.auth.logout();
  }
}
