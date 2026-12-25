import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import {
  EmptyStateComponent, KitchenPortalService, LoaderComponent, NotifyService, ORDER_STATUS_LABELS, Order, OrderStatus,
  PageHeaderComponent, Pagination, PaginationComponent,
} from '../../../../libs';
import { KitchenOrderCardComponent } from '../../components/kitchen-order-card.component';

type Tab = OrderStatus | '';

@Component({
  selector: 'app-kitchen-orders',
  standalone: true,
  imports: [LoaderComponent, EmptyStateComponent, PaginationComponent, PageHeaderComponent, KitchenOrderCardComponent],
  template: `
    <app-page-header title="الطلبات" subtitle="تتحدث القائمة تلقائياً كل ٣٠ ثانية">
      <button type="button" (click)="load()" class="px-4 py-2 rounded-xl border border-primary-700 text-primary-700"><i class="fas fa-rotate ms-1"></i> تحديث</button>
    </app-page-header>
    <div class="flex gap-2 overflow-x-auto pb-2 mb-4">
      @for (t of tabs; track t.value) {
        <button type="button" (click)="setTab(t.value)" class="px-4 py-2 rounded-xl border font-bold whitespace-nowrap"
          [class.bg-primary-800]="tab() === t.value" [class.text-white]="tab() === t.value" [class.border-primary-800]="tab() === t.value"
          [class.border-secondary-300]="tab() !== t.value" [class.text-primary-700]="tab() !== t.value" [class.bg-white]="tab() !== t.value">{{ t.label }}</button>
      }
    </div>
    @if (loading() && !orders().length) {
      <app-loader />
    } @else if (!orders().length) {
      <app-empty-state icon="fa-bag-shopping" text="لا توجد طلبات في هذه القائمة" />
    } @else {
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
        @for (o of orders(); track o._id) {
          <app-kitchen-order-card [order]="o" (updated)="onUpdated($event)" />
        }
      </div>
      <app-pagination [pagination]="pagination()" (pageChange)="load($event)" />
    }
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
    if (!silent) this.loading.set(true);
    this.portal.orders({ page, per_page: 10, status: this.tab() }).subscribe({
      next: res => { this.orders.set(res.items); this.pagination.set(res.pagination); this.loading.set(false); },
      error: err => { if (!silent) this.notify.error(err); this.loading.set(false); },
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
