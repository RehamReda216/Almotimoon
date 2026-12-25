import { Component, inject, input, output, signal } from '@angular/core';
import {
  ArDatePipe, ConfirmService, KITCHEN_ACTION_LABELS, KITCHEN_NEXT_STATUS, KitchenPortalService,
  Meal, NotifyService, ORDER_STATUS_LABELS, Order, OrderItem, OrderStatus, PricePipe, ar,
} from '../../../libs';
import { ButtonComponent } from '../../../libs/ui/design/buttons/button.component';
import { IconComponent } from '../../../libs/ui/design/icons/icon.component';
import { DASH_CARD, DashBadgeComponent } from '../../shared/dash-ui.components';
import { DashIconComponent } from '../../shared/dash-icon.component';
import { ORDER_TONES } from '../kitchen-ui';

type Action = Exclude<OrderStatus, 'pending'>;

/** One order with the status actions a kitchen may take. Emits the updated order. */
@Component({
  selector: 'app-kitchen-order-card',
  standalone: true,
  imports: [ArDatePipe, PricePipe, ButtonComponent, IconComponent, DashBadgeComponent, DashIconComponent],
  template: `
    @let o = order();
    <article [class]="card + ' flex flex-col gap-4 p-5'">
      <header class="flex flex-wrap items-start justify-between gap-2">
        <div class="min-w-0">
          <p class="text-[15px] font-bold leading-[22px] text-ink-dash">{{ volunteerName() }}</p>
          @if (volunteerPhone()) {
            <a [href]="'tel:' + volunteerPhone()" class="mt-0.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-primary-600 hover:underline" dir="ltr">
              <dash-icon name="phone" [size]="12" />{{ volunteerPhone() }}
            </a>
          }
          <p class="mt-1 text-[11px] leading-4 text-[#7A9E8A]">طلب #{{ o._id.slice(-6) }} · {{ o.createdAt | arDate: 'datetime' }}</p>
        </div>
        <dash-badge [tone]="tones[o.status]">{{ labels[o.status] }}</dash-badge>
      </header>

      <ul class="divide-y divide-[rgba(55,98,77,0.09)] rounded-[16px] border-[0.67px] border-[rgba(55,98,77,0.09)] bg-[#FAF9F4] px-3.5 text-[13px]">
        @for (i of o.items; track $index) {
          <li class="flex justify-between gap-2 py-2">
            <span class="text-ink-dash">{{ mealName(i) }} <b class="text-primary-700">× {{ i.quantity }}</b></span>
            <span class="whitespace-nowrap text-primary-600">{{ i.subtotal | price }}</span>
          </li>
        }
      </ul>

      <div class="flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <span class="font-bold text-ink-dash">الإجمالي: {{ o.total_price | price }}</span>
        @if (o.total_price) { <span class="text-[11px] text-[#7A9E8A]">يُحصّل من المتطوع عند الاستلام</span> }
      </div>

      @if (o.special_instructions) {
        <p class="flex items-start gap-2 rounded-[14px] bg-[#F5F0D8]/60 p-3 text-[13px] leading-6 text-ink">
          <app-icon name="information-circle" [size]="16" class="mt-1 text-[#91843B]" />{{ o.special_instructions }}
        </p>
      }
      @if (o.estimated_ready_time && ['accepted', 'preparing'].includes(o.status)) {
        <p class="flex items-center gap-1.5 text-[13px] text-primary-700"><app-icon name="clock" [size]="15" /> الوقت المتوقع للجاهزية: {{ o.estimated_ready_time | arDate: 'time' }}</p>
      }

      @if (choosingEta()) {
        <div class="rounded-[16px] bg-primary-50 p-3">
          <p class="mb-2 text-[13px] font-medium text-ink-dash">كم يستغرق تحضير الطلب تقريباً؟</p>
          <div class="flex flex-wrap gap-2">
            @for (m of etaOptions; track m) {
              <button appBtn="outline" size="xs" shape="pill" type="button" (click)="apply('accepted', m)" [disabled]="busy()">{{ m }} دقيقة</button>
            }
            <button appBtn="link" size="xs" type="button" (click)="choosingEta.set(false)">إلغاء</button>
          </div>
        </div>
      } @else if (actions().length) {
        <footer class="flex flex-wrap gap-2">
          @for (a of actions(); track a) {
            <button type="button" [appBtn]="a === 'cancelled' ? 'danger-outline' : 'primary'" size="sm" shape="pill" class="!h-[38px] !text-[13px]" (click)="act(a)" [disabled]="busy()">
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
  readonly tones = ORDER_TONES;
  readonly card = DASH_CARD;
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
