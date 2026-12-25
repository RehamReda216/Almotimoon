import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { KitchenPortalService, SessionService } from '../../../libs';
import { IconComponent } from '../../../libs/ui/design/icons/icon.component';
import { DashNavItem, DashShellComponent } from '../../shared/dash-shell.component';
import { pictureUrl } from '../../shared/dash-utils';

@Component({
  selector: 'app-kitchen-layout',
  standalone: true,
  imports: [RouterOutlet, DashShellComponent, IconComponent],
  template: `
    <dash-shell [nav]="nav()" [userName]="kitchenName()" [userEmail]="session.kitchen()?.email ?? ''" [userImage]="avatar()"
      profileLink="/kitchen/profile" homeLink="/kitchen" areaLabel="لوحة المطبخ" (logout)="portal.logout()">
      @if (session.kitchen(); as k) {
        @if (k.approval_status === 'pending') {
          <div role="status" class="mb-5 flex items-start gap-3 rounded-[18px] border-[0.67px] border-secondary-400 bg-[#FAF9F4] px-4 py-3 text-[13px] leading-6 text-ink">
            <span class="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F5F0D8] text-[#91843B]"><app-icon name="clock" [size]="16" /></span>
            <p>طلب تسجيل مطبخكم قيد المراجعة من الإدارة. يمكنكم إضافة الوجبات الآن وستظهر للمتطوعين بعد التفعيل.</p>
          </div>
        } @else if (k.approval_status === 'rejected') {
          <div role="alert" class="mb-5 flex items-start gap-3 rounded-[18px] border border-[#F3C9C4] bg-[#FEF2F2] px-4 py-3 text-[13px] leading-6 text-[#A44A45]">
            <span class="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-[#E53935]"><app-icon name="exclamation-triangle" [size]="16" /></span>
            <div>
              <p class="font-bold">لم تتم الموافقة على طلب تسجيل مطبخكم.</p>
              @if (k.rejection_reason) { <p class="mt-0.5">السبب: {{ k.rejection_reason }}</p> }
              <p class="mt-0.5 text-[12px]">يمكنكم تحديث بيانات المطبخ والتواصل مع إدارة المنصة لإعادة المراجعة.</p>
            </div>
          </div>
        }
      }
      <router-outlet />
    </dash-shell>
  `,
})
export class KitchenLayoutComponent implements OnInit, OnDestroy {
  session = inject(SessionService);
  portal = inject(KitchenPortalService);
  private pending = signal<number | null>(null);
  private timer?: ReturnType<typeof setInterval>;

  kitchenName = computed(() => this.session.kitchen()?.name_ar || this.session.kitchen()?.name_en || '');
  avatar = computed(() => pictureUrl(this.session.kitchen()?.profilePicture));

  nav = computed<DashNavItem[]>(() => [
    { label: 'الرئيسية', icon: 'home', link: '/kitchen', exact: true },
    { label: 'الطلبات', icon: 'bell', link: '/kitchen/orders', badge: this.pending() },
    { label: 'الوجبات', icon: 'smile', link: '/kitchen/meals' },
    { label: 'بيانات المطبخ', icon: 'user', link: '/kitchen/profile' },
  ]);

  ngOnInit(): void {
    this.portal.loadProfile().subscribe({ error: () => undefined });
    this.loadPending();
    this.timer = setInterval(() => this.loadPending(), 60_000);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private loadPending(): void {
    this.portal.orders({ status: 'pending', per_page: 1 }).subscribe({
      next: res => this.pending.set(res.pagination?.total ?? res.items.length),
      error: () => undefined,
    });
  }
}
