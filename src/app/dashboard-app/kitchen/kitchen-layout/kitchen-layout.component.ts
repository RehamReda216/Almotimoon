import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { KitchenPortalService, SessionService } from '../../../libs';
import { DashboardNavItem, DashboardShellComponent } from '../../shared/dashboard-shell.component';

@Component({
  selector: 'app-kitchen-layout',
  standalone: true,
  imports: [RouterOutlet, DashboardShellComponent],
  template: `
    <app-dashboard-shell [nav]="nav()" [userName]="kitchenName()" areaLabel="لوحة المطبخ" (logout)="portal.logout()">
      @if (session.kitchen(); as k) {
        @if (k.approval_status === 'pending') {
          <div class="mb-6 rounded-2xl border border-secondary-300 bg-secondary-100 px-5 py-4 text-primary-800 flex gap-3 items-start">
            <i class="fas fa-hourglass-half mt-1 text-secondary-700"></i>
            <p>طلب تسجيل مطبخكم قيد المراجعة من الإدارة. يمكنكم إضافة الوجبات الآن وستظهر للمتطوعين بعد التفعيل.</p>
          </div>
        } @else if (k.approval_status === 'rejected') {
          <div class="mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-red-800 flex gap-3 items-start">
            <i class="fas fa-circle-exclamation mt-1"></i>
            <div>
              <p class="font-bold">لم تتم الموافقة على طلب تسجيل مطبخكم.</p>
              @if (k.rejection_reason) { <p class="mt-1">السبب: {{ k.rejection_reason }}</p> }
              <p class="mt-1 text-sm">يمكنكم تحديث بيانات المطبخ والتواصل مع إدارة المنصة لإعادة المراجعة.</p>
            </div>
          </div>
        }
      }
      <router-outlet />
    </app-dashboard-shell>
  `,
})
export class KitchenLayoutComponent implements OnInit, OnDestroy {
  session = inject(SessionService);
  portal = inject(KitchenPortalService);
  private pending = signal<number | null>(null);
  private timer?: ReturnType<typeof setInterval>;

  kitchenName = computed(() => this.session.kitchen()?.name_ar || this.session.kitchen()?.name_en || '');

  nav = computed<DashboardNavItem[]>(() => [
    { label: 'الرئيسية', icon: 'fa-house', link: '/kitchen', exact: true },
    { label: 'الطلبات', icon: 'fa-bag-shopping', link: '/kitchen/orders', badge: this.pending() },
    { label: 'الوجبات', icon: 'fa-utensils', link: '/kitchen/meals' },
    { label: 'بيانات المطبخ', icon: 'fa-store', link: '/kitchen/profile' },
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
