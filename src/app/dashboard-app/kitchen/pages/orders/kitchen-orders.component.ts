import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { KitchenPortalService, NotifyService, ORDER_STATUS_LABELS, Order, OrderStatus, Pagination } from '../../../../libs';
import { ButtonComponent } from '../../../../libs/ui/design/buttons/button.component';
import { DsEmptyStateComponent, DsPaginationComponent } from '../../../../libs/ui/design/display/display.components';
import { IconComponent } from '../../../../libs/ui/design/icons/icon.component';
import { DASH_CARD, DashErrorComponent, DashFilterPillsComponent, DashPageHeadComponent, DashPill, DashSkeletonComponent } from '../../../shared/dash-ui.components';
import { KitchenOrderCardComponent } from '../../components/kitchen-order-card.component';

type Tab = OrderStatus | '';

@Component({
  selector: 'app-kitchen-orders',
  standalone: true,
  imports: [KitchenOrderCardComponent, DashPageHeadComponent, DashFilterPillsComponent, DashSkeletonComponent, DashErrorComponent,
    DsEmptyStateComponent, DsPaginationComponent, ButtonComponent, IconComponent],
  template: `
    <dash-page-head title="الطلبات" subtitle="تتحدث القائمة تلقائياً كل 30 ثانية">
      <button appBtn="outline" size="sm" shape="pill" class="!h-[39px] !text-[13px] !font-medium" type="button" (click)="load()" [loading]="loading() && !!orders().length">
        <app-icon name="arrow-path" [size]="16" /> تحديث
      </button>
    </dash-page-head>

    <div [class]="card + ' mt-5 px-5 py-4'">
      <dash-filter-pills [options]="pills()" [value]="tab()" (changed)="setTab($any($event))" class="!flex-nowrap overflow-x-auto no-scrollbar" />
    </div>

    <div class="mt-5">
      @if (loading() && !orders().length) {
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
          @for (i of [1, 2, 3, 4]; track i) { <dash-skel class="h-64" /> }
        </div>
      } @else if (error() && !orders().length) {
        <dash-error (retry)="load()" />
      } @else if (!orders().length) {
        <div [class]="card"><app-ds-empty title="لا توجد طلبات في هذه القائمة" text="جرّبوا حالة أخرى من الأعلى." /></div>
      } @else {
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
          @for (o of orders(); track o._id) {
            <app-kitchen-order-card [order]="o" (updated)="onUpdated($event)" />
          }
        </div>
        @if (pagination(); as p) {
          <app-ds-pagination class="mt-6 block" [page]="p.page" [totalPages]="p.total_pages" (pageChange)="load($event)" />
        }
      }
    </div>
  `,
})
export class KitchenOrdersComponent implements OnInit, OnDestroy {
  private portal = inject(KitchenPortalService);
  private notify = inject(NotifyService);

  readonly tabs: { value: Tab; label: string }[] = [
    ...(['pending', 'accepted', 'preparing', 'ready', 'picked_up', 'completed', 'cancelled'] as OrderStatus[])
      .map(s => ({ value: s as Tab, label: ORDER_STATUS_LABELS[s] })),
    { value: '', label: 'الكل' },
  ];

  readonly card = DASH_CARD;
  pills = computed<DashPill[]>(() => this.tabs.map(t => ({ value: t.value, label: t.label })));
  error = signal(false);
  tab = signal<Tab>('pending');
  orders = signal<Order[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);
  page = 1;
  private timer?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.load();
    this.timer = setInterval(() => this.load(this.page, true), 30_000);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  setTab(tab: Tab): void {
    this.tab.set(tab);
    this.orders.set([]);
    this.load(1);
  }

  load(page = this.page, silent = false): void {
    this.page = page;
    if (!silent) { this.loading.set(true); this.error.set(false); }
    this.portal.orders({ page, per_page: 10, status: this.tab() }).subscribe({
      next: res => { this.orders.set(res.items); this.pagination.set(res.pagination); this.loading.set(false); },
      error: err => { if (!silent) { this.notify.error(err); this.error.set(true); } this.loading.set(false); },
    });
  }

  onUpdated(order: Order): void {
    const tab = this.tab();
    if (tab && order.status !== tab) {
      this.orders.update(list => list.filter(o => o._id !== order._id));
    } else {
      this.orders.update(list => list.map(o => (o._id === order._id ? order : o)));
    }
  }
}
