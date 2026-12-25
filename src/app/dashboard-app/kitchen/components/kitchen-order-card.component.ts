import { Component, inject, input, output, signal } from '@angular/core';
import {
  ArDatePipe, BadgeComponent, ConfirmService, KITCHEN_ACTION_LABELS, KITCHEN_NEXT_STATUS, KitchenPortalService,
  Meal, NotifyService, ORDER_STATUS_CLASSES, ORDER_STATUS_LABELS, Order, OrderItem, OrderStatus, PricePipe, ar,
} from '../../../libs';

type Action = Exclude<OrderStatus, 'pending'>;

/** One order with the status actions a kitchen may take. Emits the updated order. */
@Component({
  selector: 'app-kitchen-order-card',
  standalone: true,
  imports: [BadgeComponent, ArDatePipe, PricePipe],
  template: `
    @let o = order();
    <article class="bg-white rounded-3xl shadow-custom p-5 flex flex-col gap-4">
      <header class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p class="font-bold text-primary-800">{{ volunteerName() }}</p>
          @if (volunteerPhone()) {
            <a [href]="'tel:' + volunteerPhone()" class="text-sm text-primary-600 hover:underline" dir="ltr"><i class="fas fa-phone ms-1"></i>{{ volunteerPhone() }}</a>
          }
          <p class="text-xs text-primary-500 mt-1">طلب #{{ o._id.slice(-6) }} · {{ o.createdAt | arDate: 'datetime' }}</p>
        </div>
        <app-badge [text]="labels[o.status]" [classes]="classes[o.status]" />
      </header>

      <ul class="divide-y divide-secondary-100 border-y border-secondary-100 text-sm">
        @for (i of o.items; track $index) {
          <li class="py-2 flex justify-between gap-2">
            <span class="text-primary-800">{{ mealName(i) }} <b>× {{ i.quantity }}</b></span>
            <span class="text-primary-600 whitespace-nowrap">{{ i.subtotal | price }}</span>
          </li>
        }
      </ul>

      <div class="flex flex-wrap justify-between gap-2 text-sm">
        <span class="font-bold text-primary-800">الإجمالي: {{ o.total_price | price }}</span>
        @if (o.total_price) { <span class="text-primary-600">يُحصّل من المتطوع عند الاستلام</span> }
      </div>

      @if (o.special_instructions) {
        <p class="text-sm bg-secondary-50 rounded-xl p-3 text-primary-800"><i class="fas fa-note-sticky ms-1 text-secondary-600"></i>{{ o.special_instructions }}</p>
      }
      @if (o.estimated_ready_time && ['accepted', 'preparing'].includes(o.status)) {
        <p class="text-sm text-primary-700"><i class="fas fa-clock ms-1"></i> الوقت المتوقع للجاهزية: {{ o.estimated_ready_time | arDate: 'time' }}</p>
      }

      @if (choosingEta()) {
        <div class="rounded-2xl bg-secondary-50 p-3">
          <p class="text-sm text-primary-800 mb-2">كم يستغرق تحضير الطلب تقريباً؟</p>
          <div class="flex flex-wrap gap-2">
            @for (m of etaOptions; track m) {
              <button type="button" (click)="apply('accepted', m)" [disabled]="busy()"
                class="px-3 py-1.5 rounded-lg border border-primary-700 text-primary-800 hover:bg-primary-50 disabled:opacity-50">{{ m }} دقيقة</button>
            }
            <button type="button" (click)="choosingEta.set(false)" class="px-3 py-1.5 text-primary-600">إلغاء</button>
          </div>
        </div>
      } @else if (actions().length) {
        <footer class="flex flex-wrap gap-2">
          @for (a of actions(); track a) {
            <button type="button" (click)="act(a)" [disabled]="busy()"
              class="px-4 py-2 rounded-xl font-bold disabled:opacity-50"
              [class.bg-primary-800]="a !== 'cancelled'" [class.text-white]="a !== 'cancelled'"
              [class.border]="a === 'cancelled'" [class.border-red-600]="a === 'cancelled'" [class.text-red-700]="a === 'cancelled'">
              {{ actionLabels[a] }}
            </button>
          }
        </footer>
      }
    </article>
  `,
})
export class KitchenOrderCardComponent {
  private portal = inject(KitchenPortalService);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);

  order = input.required<Order>();
  updated = output<Order>();

  readonly labels = ORDER_STATUS_LABELS;
  readonly classes = ORDER_STATUS_CLASSES;
  readonly actionLabels = KITCHEN_ACTION_LABELS;
  readonly etaOptions = [15, 30, 45, 60, 90];

  busy = signal(false);
  choosingEta = signal(false);

  actions(): Action[] {
    return KITCHEN_NEXT_STATUS[this.order().status];
  }

  volunteerName(): string {
    const v = this.order().volunteer_id;
    return typeof v === 'object' && v ? v.name : 'متطوع';
  }

  volunteerPhone(): string {
    const v = this.order().volunteer_id;
    return typeof v === 'object' && v ? v.phone_number ?? '' : '';
  }

  mealName(i: OrderItem): string {
    const m = i.meal_id as Meal | string;
    return typeof m === 'object' && m ? ar(m.name_ar, m.name_en) : 'وجبة';
  }

  async act(action: Action): Promise<void> {
    if (action === 'accepted') {
      this.choosingEta.set(true);
      return;
    }
    if (action === 'cancelled') {
      const ok = await this.confirm.ask({
        title: 'رفض الطلب',
        message: 'هل تريد رفض / إلغاء هذا الطلب؟ سيظهر للمتطوع أنه ملغي.',
        confirmText: 'رفض الطلب',
        danger: true,
      });
      if (!ok) return;
    }
    this.apply(action);
  }

  apply(action: Action, minutes?: number): void {
    this.busy.set(true);
    this.portal.updateOrderStatus(this.order()._id, action, minutes).subscribe({
      next: order => {
        this.busy.set(false);
        this.choosingEta.set(false);
        this.notify.success(`تم: ${ORDER_STATUS_LABELS[order.status]}`);
        this.updated.emit(order);
      },
      error: err => { this.busy.set(false); this.notify.error(err); },
    });
  }
}
