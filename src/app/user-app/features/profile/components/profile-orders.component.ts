import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Kitchen, Meal, Order, OrderStats, OrderStatus, Pagination } from '../../../../libs/models/api.models';
import { OrdersService } from '../../../../libs/services/api/content.services';
import {
  ConfirmService, DsPaginationComponent, NotifyService, SelectFieldComponent, SelectOption, SkeletonComponent, formatCount, gregorianDate,
} from '../../../../libs/ui/design';
import { firstImage } from '../../../../libs/utils/format';
import { ORDER_STATUS_LABELS } from '../../../../libs/utils/labels';

/** How far along an order is (the vol-orders-card progress bar). */
const PROGRESS: Record<OrderStatus, number> = {
  pending: 15, accepted: 30, preparing: 50, ready: 70, picked_up: 85, completed: 100, cancelled: 0,
};
/** Status chip colours (the card's "IN PROGRESS" tag, in brand tones). */
const CHIP: Record<OrderStatus, string> = {
  pending: 'bg-secondary-100 text-secondary-700',
  accepted: 'bg-primary-50 text-primary-600',
  preparing: 'bg-primary-50 text-primary-600',
  ready: 'bg-primary-100 text-primary-700',
  picked_up: 'bg-primary-100 text-primary-700',
  completed: 'bg-success-soft text-success',
  cancelled: 'bg-danger-soft text-danger',
};

/** The volunteer's food orders: stats + list (vol-orders-card), filter and pagination. */
@Component({
  selector: 'app-profile-orders',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FormsModule, SelectFieldComponent, SkeletonComponent, DsPaginationComponent],
  host: { class: 'block' },
  template: `
    <section aria-labelledby="orders-title">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p class="text-[12px] font-bold leading-[21px] text-primary-600 md:text-[14px]">وجبات أطعمتها</p>
          <h2 id="orders-title" class="pt-1 text-[22px] font-bold leading-[33px] text-primary-700 md:text-[26px] md:leading-[39px]">طلباتي</h2>
        </div>
        <div class="flex items-center gap-2">
          <app-select-field look="filter" [options]="statusOptions" placeholder="كل الحالات" [ngModel]="status()" (ngModelChange)="onStatus($event)"
            class="w-[170px]" aria-label="تصفية حسب الحالة" />
          <a routerLink="/meals" class="whitespace-nowrap p-2 text-[13px] font-bold leading-6 text-primary-700 hover:underline md:text-[16px]">طلب جديد ←</a>
        </div>
      </div>

      @if (stats(); as s) {
        <dl class="mt-3.5 grid grid-cols-2 gap-3 md:grid-cols-3">
          <div class="rounded-2xl border-[0.67px] border-primary-700/[.12] bg-primary-50 px-4 py-3">
            <dt class="text-[12px] font-medium text-[#71847A]">طلبات مكتملة</dt>
            <dd class="text-[22px] font-bold text-primary-700">{{ count(s.completed_orders) }}</dd>
          </div>
          <div class="rounded-2xl border-[0.67px] border-primary-700/[.12] bg-primary-50 px-4 py-3">
            <dt class="text-[12px] font-medium text-[#71847A]">وجبات وصلت لمستحقيها</dt>
            <dd class="text-[22px] font-bold text-primary-700">{{ count(s.meals_delivered) }}</dd>
          </div>
          <div class="col-span-2 rounded-2xl border-[0.67px] border-primary-700/[.12] bg-primary-50 px-4 py-3 md:col-span-1">
            <dt class="text-[12px] font-medium text-[#71847A]">طلبات جارية</dt>
            <dd class="text-[22px] font-bold text-primary-700">{{ count(s.active_orders) }}</dd>
          </div>
        </dl>
      }

      <div class="mt-3.5">
        @if (loading()) {
          <div class="grid gap-4 md:grid-cols-2">
            @for (i of [1, 2]; track i) { <app-skeleton class="h-[200px] rounded-[11px]" /> }
          </div>
        } @else if (failed()) {
          <div class="rounded-[20px] border-[0.67px] border-primary-700/[.15] bg-white/[.52] p-6 text-center">
            <p class="text-[15px] text-ink">تعذر تحميل الطلبات.</p>
            <button type="button" class="mt-2 text-[14px] font-bold text-primary-700 underline" (click)="load()">إعادة المحاولة</button>
          </div>
        } @else if (!orders().length) {
          <div class="rounded-[20px] border-[0.67px] border-primary-700/[.15] bg-white/[.52] p-6 text-center">
            <p class="text-[15px] text-ink">{{ status() ? 'لا توجد طلبات بهذه الحالة.' : 'لسه ما طلبتش وجبات.' }}</p>
            <a routerLink="/meals" class="mt-2 inline-block text-[14px] font-bold text-primary-700 underline">تصفح الوجبات وأطعم محتاجًا</a>
          </div>
        } @else {
          <ul class="grid gap-4 md:grid-cols-2">
            @for (o of orders(); track o._id) {
              <li class="flex flex-col gap-4 rounded-[11px] border-2 border-[#E0E6ED] bg-white p-5 shadow-[0_7px_14px_#D3DAE2] md:gap-5 md:p-6">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <h3 class="truncate text-[18px] font-bold leading-7 text-ink">{{ kitchenName(o) }}</h3>
                    <p class="text-[12px] font-medium text-[#71847A]">{{ date(o.createdAt) }} · {{ count(o.total_price) }} ج.م</p>
                  </div>
                  <span class="shrink-0 rounded-md px-3 py-1 text-[13px] font-bold leading-6" [class]="chip[o.status]">{{ labels[o.status] }}</span>
                </div>

                <div class="flex items-center" [attr.aria-label]="itemsSummary(o)" role="img">
                  @for (it of o.items.slice(0, 4); track $index) {
                    <img [src]="mealImage(it.meal_id)" [alt]="mealName(it.meal_id)"
                      class="-ms-3 h-14 w-14 rounded-full border-[3px] border-white object-cover shadow-[0_0_14px_#D3DAE2] first:ms-0" />
                  }
                  @if (o.items.length > 4) {
                    <span class="-ms-3 rounded-full border-2 border-[#E0E6ED] bg-white px-3 py-1 text-[14px] font-bold text-primary-600">+{{ o.items.length - 4 }}</span>
                  }
                  <span class="ms-3 min-w-0 truncate text-[13px] text-muted-2">{{ itemsSummary(o) }}</span>
                </div>

                <div>
                  <p class="text-end text-[14px] font-bold text-primary-600" aria-hidden="true">{{ progress[o.status] }}%</p>
                  <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-[#D3DAE2]" role="progressbar" [attr.aria-valuenow]="progress[o.status]" aria-valuemin="0" aria-valuemax="100" aria-label="تقدم الطلب">
                    <div class="h-full rounded-full" [class]="o.status === 'cancelled' ? 'bg-danger' : 'bg-primary-600'" [style.width.%]="progress[o.status]"></div>
                  </div>
                </div>

                <div class="flex flex-wrap gap-2">
                  <a [routerLink]="['/orders', o._id]" class="rounded-[10px] border border-primary-700 px-4 py-1.5 text-[13px] font-bold text-primary-700 hover:bg-primary-50">التفاصيل</a>
                  @if (o.status === 'picked_up') {
                    <button type="button" (click)="confirmDelivery(o)" [disabled]="busyId() === o._id"
                      class="rounded-[10px] bg-primary-700 px-4 py-1.5 text-[13px] font-bold text-white hover:bg-primary-800 disabled:opacity-50">تأكيد التوزيع</button>
                  }
                  @if (o.status === 'pending' || o.status === 'accepted') {
                    <button type="button" (click)="cancel(o)" [disabled]="busyId() === o._id"
                      class="rounded-[10px] border border-[#D9A49E] bg-[#FFF9F7] px-4 py-1.5 text-[13px] font-bold text-[#8C352D] hover:bg-[#FBEDE9] disabled:opacity-50">إلغاء</button>
                  }
                </div>
              </li>
            }
          </ul>
          @if ((pagination()?.total_pages ?? 1) > 1) {
            <app-ds-pagination class="mt-4" [page]="page" [totalPages]="pagination()!.total_pages" (pageChange)="load($event)" />
          }
        }
      </div>
    </section>
  `,
})
export class ProfileOrdersComponent implements OnInit {
  private api = inject(OrdersService);
  private notify = inject(NotifyService);
  private confirm = inject(ConfirmService);

  readonly labels = ORDER_STATUS_LABELS;
  readonly chip = CHIP;
  readonly progress = PROGRESS;
  readonly count = formatCount;
  readonly statusOptions: SelectOption<OrderStatus | ''>[] = [
    { value: '', label: 'كل الحالات' },
    ...(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map(s => ({ value: s, label: ORDER_STATUS_LABELS[s] })),
  ];

  orders = signal<Order[]>([]);
  pagination = signal<Pagination | null>(null);
  stats = signal<OrderStats | null>(null);
  loading = signal(true);
  failed = signal(false);
  status = signal<OrderStatus | ''>('');
  busyId = signal<string | null>(null);
  page = 1;

  ngOnInit(): void {
    this.load(1);
    this.loadStats();
  }

  load(page = this.page): void {
    this.page = page;
    this.loading.set(true);
    this.failed.set(false);
    this.api
      .mine({ page, per_page: 6, status: this.status() || undefined })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: res => {
          this.orders.set(res.items);
          this.pagination.set(res.pagination);
        },
        error: () => this.failed.set(true),
      });
  }

  loadStats(): void {
    this.api.stats().subscribe({ next: s => this.stats.set(s), error: () => undefined });
  }

  onStatus(value: OrderStatus | '' | null): void {
    this.status.set(value ?? '');
    this.load(1);
  }

  date(d: string): string {
    return gregorianDate(d);
  }

  kitchenName(o: Order): string {
    const k = o.kitchen_id as Kitchen | string;
    return (typeof k === 'object' && (k.name_ar || k.name_en)) || 'مطبخ';
  }

  mealName(m: string | Meal): string {
    return typeof m === 'object' ? m.name_ar || m.name_en || 'وجبة' : 'وجبة';
  }

  mealImage(m: string | Meal): string {
    return firstImage(typeof m === 'object' ? m.attachments : null, 'assets/design/placeholders/meetup-2.jpg');
  }

  itemsSummary(o: Order): string {
    return o.items.map(i => `${this.mealName(i.meal_id)} × ${i.quantity}`).join('، ');
  }

  async cancel(o: Order): Promise<void> {
    const ok = await this.confirm.ask({ title: 'إلغاء الطلب', message: 'هل تريد إلغاء هذا الطلب؟', confirmText: 'إلغاء الطلب', cancelText: 'تراجع', danger: true });
    if (!ok) return;
    this.busyId.set(o._id);
    this.api
      .cancel(o._id)
      .pipe(finalize(() => this.busyId.set(null)))
      .subscribe({
        next: () => {
          this.notify.success('تم إلغاء الطلب');
          this.load();
          this.loadStats();
        },
        error: err => this.notify.error(err),
      });
  }

  async confirmDelivery(o: Order): Promise<void> {
    const ok = await this.confirm.ask({ title: 'تأكيد التوزيع', message: 'هل وصلت الوجبات إلى مستحقيها؟', confirmText: 'نعم، تم التوزيع' });
    if (!ok) return;
    this.busyId.set(o._id);
    this.api
      .confirmDelivery(o._id)
      .pipe(finalize(() => this.busyId.set(null)))
      .subscribe({
        next: () => {
          this.notify.success('جزاك الله خيرًا! تم تأكيد التوزيع');
          this.load();
          this.loadStats();
        },
        error: err => this.notify.error(err),
      });
  }
}
