import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AdminService, Kitchen, Meal, NotifyService, ORDER_STATUS_LABELS, Order, OrderItem, OrderStatus, Pagination, PricePipe, ar,
} from '../../../../libs';
import { DialogComponent } from '../../../../libs/ui/design/dialog/dialog.component';
import { DsEmptyStateComponent, DsPaginationComponent } from '../../../../libs/ui/design/display/display.components';
import { ArDateFmtPipe, gregorianDate, clockTime } from '../../../../libs/utils/arabic-dates';
import {
  DASH_CARD, DashBadgeComponent, DashErrorComponent, DashExportMenuComponent, DashFilterPillsComponent, DashPageHeadComponent, DashPill,
} from '../../../shared/dash-ui.components';
import { exportRows } from '../../../shared/dash-utils';
import { ORDER_TONES } from '../../../kitchen/kitchen-ui';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [PricePipe, ArDateFmtPipe, DialogComponent, DsEmptyStateComponent, DsPaginationComponent, DashBadgeComponent, DashErrorComponent,
    DashExportMenuComponent, DashFilterPillsComponent, DashPageHeadComponent],
  template: `
    <dash-page-head title="الطلبات" subtitle="متابعة طلبات المتطوعين من المطابخ (للاطلاع فقط)">
      <dash-export-menu [disabled]="!orders().length" (export)="export($event)" />
    </dash-page-head>

    <div [class]="card + ' mt-5 px-5 py-4'">
      <dash-filter-pills [options]="pills" [value]="status" (changed)="status = $any($event); load(1)" class="!flex-nowrap overflow-x-auto no-scrollbar" />
    </div>

    <div [class]="card + ' mt-5 overflow-hidden'">
      @if (loading()) {
        <div class="space-y-2 p-5">@for (i of [1, 2, 3, 4, 5]; track i) { <div class="h-11 animate-pulse rounded-xl bg-[#F7F4EA]"></div> }</div>
      } @else if (error()) {
        <dash-error class="m-5" (retry)="load()" />
      } @else if (!orders().length) {
        <app-ds-empty title="لا توجد طلبات" />
      } @else {
        <div class="overflow-x-auto">
          <table class="w-full min-w-[820px] text-right text-[13px]">
            <thead class="bg-[#FAF9F4] text-[11px] font-bold text-[#7A9E8A]">
              <tr><th class="px-4 py-3">التاريخ</th><th class="px-4 py-3">المتطوع</th><th class="px-4 py-3">المطبخ</th><th class="px-4 py-3">الوجبات</th><th class="px-4 py-3">الإجمالي</th><th class="px-4 py-3">الحالة</th></tr>
            </thead>
            <tbody class="divide-y divide-[rgba(55,98,77,0.09)]">
              @for (o of orders(); track o._id) {
                <tr class="cursor-pointer transition hover:bg-[#FAF9F4]" tabindex="0" (click)="selected.set(o)" (keydown.enter)="selected.set(o)">
                  <td class="whitespace-nowrap px-4 py-3 text-[#7A9E8A]">{{ o.createdAt | arDateFmt: 'gregorian' }} · {{ o.createdAt | arDateFmt: 'time' }}</td>
                  <td class="px-4 py-3"><span class="font-bold text-ink-dash">{{ volunteer(o).name }}</span><br /><span class="text-[11px] text-[#7A9E8A]" dir="ltr">{{ volunteer(o).phone }}</span></td>
                  <td class="px-4 py-3">{{ kitchenName(o) }}</td>
                  <td class="px-4 py-3">{{ itemsCount(o) }}</td>
                  <td class="whitespace-nowrap px-4 py-3 font-bold">{{ o.total_price | price }}</td>
                  <td class="px-4 py-3"><dash-badge [tone]="tones[o.status]">{{ labels[o.status] }}</dash-badge></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
    @if (pagination(); as p) {
      <app-ds-pagination class="mt-6 block" [page]="p.page" [totalPages]="p.total_pages" (pageChange)="load($event)" />
    }

    <app-dialog [open]="!!selected()" (openChange)="!$event && selected.set(null)" title="تفاصيل الطلب" size="sm">
      @if (selected(); as o) {
        <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
          <dash-badge [tone]="tones[o.status]">{{ labels[o.status] }}</dash-badge>
          <span class="text-[12px] text-[#7A9E8A]">{{ o.createdAt | arDateFmt: 'gregorian' }} · {{ o.createdAt | arDateFmt: 'time' }}</span>
        </div>
        <dl class="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div class="rounded-[16px] border-[0.67px] border-[rgba(55,98,77,0.09)] bg-[#FAF9F4] px-3 py-2.5"><dt class="text-[11px] font-medium text-[#7A9E8A]">المتطوع</dt><dd class="text-[13px] font-bold">{{ volunteer(o).name }} <span dir="ltr" class="font-normal">{{ volunteer(o).phone }}</span></dd></div>
          <div class="rounded-[16px] border-[0.67px] border-[rgba(55,98,77,0.09)] bg-[#FAF9F4] px-3 py-2.5"><dt class="text-[11px] font-medium text-[#7A9E8A]">المطبخ</dt><dd class="text-[13px] font-bold">{{ kitchenName(o) }}</dd></div>
          @if (o.special_instructions) { <div class="rounded-[16px] border-[0.67px] border-[rgba(55,98,77,0.09)] bg-[#FAF9F4] px-3 py-2.5 sm:col-span-2"><dt class="text-[11px] font-medium text-[#7A9E8A]">ملاحظات</dt><dd class="text-[13px]">{{ o.special_instructions }}</dd></div> }
          @if (o.completed_at) { <div class="rounded-[16px] border-[0.67px] border-[rgba(55,98,77,0.09)] bg-[#FAF9F4] px-3 py-2.5"><dt class="text-[11px] font-medium text-[#7A9E8A]">تم التوزيع</dt><dd class="text-[13px] font-bold">{{ o.completed_at | arDateFmt: 'gregorian' }}</dd></div> }
        </dl>
        <ul class="divide-y divide-[rgba(55,98,77,0.09)] rounded-[16px] border-[0.67px] border-[rgba(55,98,77,0.09)] bg-white px-3.5 text-[13px]">
          @for (i of o.items; track $index) {
            <li class="flex justify-between py-2"><span>{{ mealName(i) }} × {{ i.quantity }}</span><span>{{ i.subtotal | price }}</span></li>
          }
        </ul>
        <p class="mt-3 flex justify-between text-[14px] font-bold text-ink-dash"><span>الإجمالي</span><span>{{ o.total_price | price }}</span></p>
      }
    </app-dialog>
  `,
})
export class AdminOrdersComponent implements OnInit {
  private admin = inject(AdminService);
  private notify = inject(NotifyService);

  readonly statuses = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];
  readonly labels = ORDER_STATUS_LABELS;
  readonly tones = ORDER_TONES;
  readonly card = DASH_CARD;
  readonly pills: DashPill[] = [{ value: '', label: 'كل الحالات' }, ...this.statuses.map(s => ({ value: s, label: ORDER_STATUS_LABELS[s] }))];
  error = signal(false);

  orders = signal<Order[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);
  selected = signal<Order | null>(null);
  status: OrderStatus | '' = '';
  page = 1;

  ngOnInit(): void {
    this.load();
  }

  load(page = this.page): void {
    this.page = page;
    this.loading.set(true);
    this.error.set(false);
    this.admin.orders({ page, per_page: 15, status: this.status }).subscribe({
      next: res => { this.orders.set(res.items); this.pagination.set(res.pagination); this.loading.set(false); },
      error: err => { this.notify.error(err); this.error.set(true); this.loading.set(false); },
    });
  }

  export(kind: 'excel' | 'pdf'): void {
    exportRows(kind, 'الطلبات', 'orders', this.orders(), [
      { header: 'رقم الطلب', value: o => o._id.slice(-6) },
      { header: 'التاريخ', value: o => `${gregorianDate(o.createdAt)} ${clockTime(o.createdAt)}` },
      { header: 'المتطوع', value: o => this.volunteer(o).name },
      { header: 'الهاتف', value: o => this.volunteer(o).phone },
      { header: 'المطبخ', value: o => this.kitchenName(o) },
      { header: 'عدد الوجبات', value: o => this.itemsCount(o) },
      { header: 'الإجمالي', value: o => o.total_price },
      { header: 'الحالة', value: o => ORDER_STATUS_LABELS[o.status] },
    ]);
  }

  volunteer(o: Order): { name: string; phone: string } {
    return typeof o.volunteer_id === 'object' && o.volunteer_id
      ? { name: o.volunteer_id.name, phone: o.volunteer_id.phone_number ?? '' }
      : { name: '—', phone: '' };
  }

  kitchenName(o: Order): string {
    const k = o.kitchen_id as Kitchen | string;
    return typeof k === 'object' && k ? ar(k.name_ar, k.name_en) : '—';
  }

  mealName(i: OrderItem): string {
    const m = i.meal_id as Meal | string;
    return typeof m === 'object' && m ? ar(m.name_ar, m.name_en) : 'وجبة';
  }

  itemsCount(o: Order): number {
    return o.items.reduce((s, i) => s + i.quantity, 0);
  }
}
