import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AdminService, ArDatePipe, BadgeComponent, EmptyStateComponent, Kitchen, LoaderComponent, Meal, ModalComponent,
  NotifyService, ORDER_STATUS_CLASSES, ORDER_STATUS_LABELS, Order, OrderItem, OrderStatus, PageHeaderComponent,
  Pagination, PaginationComponent, PricePipe, ar,
} from '../../../../libs';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [FormsModule, LoaderComponent, EmptyStateComponent, PaginationComponent, PageHeaderComponent, ModalComponent, BadgeComponent, ArDatePipe, PricePipe],
  template: `
    <app-page-header title="الطلبات" subtitle="متابعة طلبات المتطوعين من المطابخ (للاطلاع فقط)">
      <select [(ngModel)]="status" (ngModelChange)="load(1)" class="rounded-xl border border-secondary-300 bg-white py-2 focus:border-primary-600 focus:ring-0">
        <option value="">كل الحالات</option>
        @for (s of statuses; track s) { <option [value]="s">{{ labels[s] }}</option> }
      </select>
    </app-page-header>
    <div class="bg-white rounded-3xl shadow-custom p-4 md:p-6">
      @if (loading()) {
        <app-loader />
      } @else if (!orders().length) {
        <app-empty-state icon="fa-bag-shopping" text="لا توجد طلبات" />
      } @else {
        <div class="overflow-x-auto">
          <table class="w-full min-w-[800px] text-right text-sm">
            <thead class="text-primary-600 border-b border-secondary-200">
              <tr><th class="py-3 px-2">التاريخ</th><th class="py-3 px-2">المتطوع</th><th class="py-3 px-2">المطبخ</th><th class="py-3 px-2">الوجبات</th><th class="py-3 px-2">الإجمالي</th><th class="py-3 px-2">الحالة</th></tr>
            </thead>
            <tbody class="divide-y divide-secondary-100">
              @for (o of orders(); track o._id) {
                <tr class="hover:bg-secondary-50 cursor-pointer" (click)="selected.set(o)">
                  <td class="py-3 px-2 whitespace-nowrap">{{ o.createdAt | arDate: 'datetime' }}</td>
                  <td class="py-3 px-2">{{ volunteer(o).name }}<br /><span class="text-xs text-primary-500" dir="ltr">{{ volunteer(o).phone }}</span></td>
                  <td class="py-3 px-2">{{ kitchenName(o) }}</td>
                  <td class="py-3 px-2">{{ itemsCount(o) }}</td>
                  <td class="py-3 px-2 whitespace-nowrap">{{ o.total_price | price }}</td>
                  <td class="py-3 px-2"><app-badge [text]="labels[o.status]" [classes]="classes[o.status]" /></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [pagination]="pagination()" (pageChange)="load($event)" />
      }
    </div>

    <app-modal [open]="!!selected()" title="تفاصيل الطلب" size="lg" (closed)="selected.set(null)">
      @if (selected(); as o) {
        <div class="flex flex-wrap justify-between gap-2 mb-4">
          <app-badge [text]="labels[o.status]" [classes]="classes[o.status]" />
          <span class="text-sm text-primary-600">{{ o.createdAt | arDate: 'datetime' }}</span>
        </div>
        <dl class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 text-primary-800">
          <div><dt class="text-xs text-primary-500">المتطوع</dt><dd>{{ volunteer(o).name }} <span dir="ltr">{{ volunteer(o).phone }}</span></dd></div>
          <div><dt class="text-xs text-primary-500">المطبخ</dt><dd>{{ kitchenName(o) }}</dd></div>
          @if (o.special_instructions) { <div class="sm:col-span-2"><dt class="text-xs text-primary-500">ملاحظات</dt><dd>{{ o.special_instructions }}</dd></div> }
          @if (o.completed_at) { <div><dt class="text-xs text-primary-500">تم التوزيع</dt><dd>{{ o.completed_at | arDate: 'datetime' }}</dd></div> }
        </dl>
        <ul class="divide-y divide-secondary-200 border-y border-secondary-200">
          @for (i of o.items; track $index) {
            <li class="py-2 flex justify-between"><span>{{ mealName(i) }} × {{ i.quantity }}</span><span>{{ i.subtotal | price }}</span></li>
          }
        </ul>
        <p class="flex justify-between font-bold text-primary-800 mt-3"><span>الإجمالي</span><span>{{ o.total_price | price }}</span></p>
      }
    </app-modal>
  `,
})
export class AdminOrdersComponent implements OnInit {
  private admin = inject(AdminService);
  private notify = inject(NotifyService);

  readonly statuses = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];
  readonly labels = ORDER_STATUS_LABELS;
  readonly classes = ORDER_STATUS_CLASSES;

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
    this.admin.orders({ page, per_page: 15, status: this.status }).subscribe({
      next: res => { this.orders.set(res.items); this.pagination.set(res.pagination); this.loading.set(false); },
      error: err => { this.notify.error(err); this.loading.set(false); },
    });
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
