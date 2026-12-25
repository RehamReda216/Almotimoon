import { Component, OnDestroy, OnInit, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Kitchen, Meal, Order, OrderStatus } from '../../../../libs/models/api.models';
import { OrdersService } from '../../../../libs/services/api/content.services';
import { ConfirmService } from '../../../../libs/ui/confirm.service';
import { NotifyService } from '../../../../libs/ui/notify.service';
import {
  ButtonComponent, DsEmptyStateComponent, IconComponent, PillComponent, PillTone, SkeletonComponent, clockTime, gregorianDate,
} from '../../../../libs/ui/design';
import { ORDER_STATUS_LABELS } from '../../../../libs/utils/labels';
import { priceText } from '../../../shared/components/meal-card/meal-format';

const STATUS_TONES: Record<OrderStatus, PillTone> = {
  pending: 'waiting',
  accepted: 'soft',
  preparing: 'soft',
  ready: 'success',
  picked_up: 'mint',
  completed: 'green',
  cancelled: 'danger',
};

const FLOW: OrderStatus[] = ['pending', 'accepted', 'preparing', 'ready', 'picked_up', 'completed'];
const FINAL: OrderStatus[] = ['completed', 'cancelled'];

@Component({
  selector: 'app-order-details',
  standalone: true,
  imports: [RouterLink, ButtonComponent, IconComponent, PillComponent, SkeletonComponent, DsEmptyStateComponent],
  templateUrl: './order-details.component.html',
})
export class OrderDetailsComponent implements OnInit, OnDestroy {
  /** route param (withComponentInputBinding) */
  id = input.required<string>();

  private ordersApi = inject(OrdersService);
  private notify = inject(NotifyService);
  private confirm = inject(ConfirmService);

  readonly labels = ORDER_STATUS_LABELS;
  readonly tones = STATUS_TONES;
  readonly priceText = priceText;
  readonly flow = FLOW;

  order = signal<Order | null>(null);
  loading = signal(true);
  notFound = signal(false);
  busy = signal(false);
  private timer: ReturnType<typeof setInterval> | null = null;

  kitchen = computed(() => {
    const k = this.order()?.kitchen_id;
    return k && typeof k !== 'string' ? (k as Kitchen) : null;
  });

  stepIndex = computed(() => {
    const o = this.order();
    return o ? FLOW.indexOf(o.status) : -1;
  });

  mapsUrl = computed(() => {
    const loc = this.kitchen()?.location;
    if (loc?.latitude != null && loc?.longitude != null) {
      return `https://www.google.com/maps/search/?api=1&query=${loc.latitude},${loc.longitude}`;
    }
    const text = [loc?.address, loc?.city, loc?.country].filter(Boolean).join(', ');
    return text ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}` : null;
  });

  ngOnInit(): void {
    this.load(true);
    this.timer = setInterval(() => {
      const o = this.order();
      if (o && !FINAL.includes(o.status)) this.load(false);
    }, 30_000);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  load(showLoader: boolean): void {
    if (showLoader) this.loading.set(true);
    this.ordersApi
      .get(this.id())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: o => this.order.set(o),
        error: err => {
          if (showLoader) {
            this.notFound.set(true);
            this.notify.error(err);
          }
        },
      });
  }

  dateTime(d?: string | null): string {
    return d ? `${gregorianDate(d)} · ${clockTime(d)}` : '';
  }

  kitchenName(): string {
    const k = this.kitchen();
    return k ? k.name_ar || k.name_en || '' : '';
  }

  mealName(item: Order['items'][number]): string {
    const m = item.meal_id as Meal | string;
    return typeof m === 'string' ? 'وجبة' : m.name_ar || m.name_en || 'وجبة';
  }

  canCancel(o: Order): boolean {
    return o.status === 'pending' || o.status === 'accepted';
  }

  async cancel(o: Order): Promise<void> {
    if (!(await this.confirm.ask({ message: 'هل تريد إلغاء هذا الطلب؟', confirmText: 'إلغاء الطلب', danger: true }))) return;
    this.busy.set(true);
    this.ordersApi.cancel(o._id).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: updated => {
        this.order.set(updated);
        this.notify.success('تم إلغاء الطلب');
      },
      error: err => this.notify.error(err),
    });
  }

  async confirmDelivery(o: Order): Promise<void> {
    if (!(await this.confirm.ask({ message: 'هل وصلت الوجبات إلى مستحقيها؟', confirmText: 'نعم، تم التوزيع' }))) return;
    this.busy.set(true);
    this.ordersApi.confirmDelivery(o._id).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: updated => {
        this.order.set(updated);
        this.notify.success('جزاك الله خيراً! تم تأكيد التوزيع');
      },
      error: err => this.notify.error(err),
    });
  }
}
