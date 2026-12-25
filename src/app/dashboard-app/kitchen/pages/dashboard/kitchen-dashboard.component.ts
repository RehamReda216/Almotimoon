import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  ArNumberPipe, EmptyStateComponent, KitchenPortalService, LoaderComponent, NotifyService, Order, SessionService,
} from '../../../../libs';
import { KitchenOrderCardComponent } from '../../components/kitchen-order-card.component';

const total = (r: { items: unknown[]; pagination: { total: number } | null }) => r.pagination?.total ?? r.items.length;

@Component({
  selector: 'app-kitchen-dashboard',
  standalone: true,
  imports: [RouterLink, LoaderComponent, EmptyStateComponent, ArNumberPipe, KitchenOrderCardComponent],
  template: `
    <h1 class="text-3xl font-bold text-primary-800 mb-1">أهلاً {{ session.kitchen()?.name_ar || session.kitchen()?.name_en }}</h1>
    <p class="text-primary-600 mb-8">شكراً لمشاركتكم في إطعام المحتاجين</p>

    @if (loading()) {
      <app-loader />
    } @else {
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <a routerLink="/kitchen/orders" class="bg-white rounded-3xl shadow-custom p-5 block hover:ring-2 hover:ring-primary-300">
          <p class="text-primary-600 text-sm"><i class="fas fa-bell ms-1"></i> طلبات جديدة</p>
          <p class="text-4xl font-bold text-primary-800 mt-2">{{ counts().pending | arNumber }}</p>
        </a>
        <div class="bg-white rounded-3xl shadow-custom p-5">
          <p class="text-primary-600 text-sm"><i class="fas fa-fire-burner ms-1"></i> قيد التنفيذ</p>
          <p class="text-4xl font-bold text-primary-800 mt-2">{{ counts().active | arNumber }}</p>
        </div>
        <a routerLink="/kitchen/meals" class="bg-white rounded-3xl shadow-custom p-5 block hover:ring-2 hover:ring-primary-300">
          <p class="text-primary-600 text-sm"><i class="fas fa-utensils ms-1"></i> الوجبات</p>
          <p class="text-4xl font-bold text-primary-800 mt-2">{{ counts().meals | arNumber }}</p>
        </a>
        <div class="bg-white rounded-3xl shadow-custom p-5">
          <p class="text-primary-600 text-sm"><i class="fas fa-chart-line ms-1"></i> إجمالي الطلبات</p>
          <p class="text-4xl font-bold text-primary-800 mt-2">{{ (session.kitchen()?.total_orders ?? 0) | arNumber }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section class="xl:col-span-2">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-xl font-bold text-primary-800">أحدث الطلبات</h2>
            <a routerLink="/kitchen/orders" class="text-primary-700 hover:underline">كل الطلبات</a>
          </div>
          @if (!latest().length) {
            <div class="bg-white rounded-3xl shadow-custom"><app-empty-state icon="fa-bag-shopping" text="لا توجد طلبات بعد" /></div>
          } @else {
            <div class="grid grid-cols-1 gap-4">
              @for (o of latest(); track o._id) {
                <app-kitchen-order-card [order]="o" (updated)="onUpdated($event)" />
              }
            </div>
          }
        </section>

        <section class="bg-white rounded-3xl shadow-custom p-6 h-fit">
          <h2 class="text-xl font-bold text-primary-800 mb-1">اكتمال الملف</h2>
          <p class="text-sm text-primary-600 mb-4">ملف مكتمل يزيد ثقة المتطوعين بمطبخكم</p>
          <div class="h-3 rounded-full bg-secondary-100 overflow-hidden mb-4">
            <div class="h-full bg-primary-600 rounded-full" [style.width.%]="progress()"></div>
          </div>
          <ul class="space-y-3">
            @for (c of checklist(); track c.label) {
              <li class="flex items-center gap-3">
                <i class="fas" [class.fa-circle-check]="c.done" [class.text-primary-600]="c.done" [class.fa-circle]="!c.done" [class.text-secondary-300]="!c.done"></i>
                <a [routerLink]="c.link" class="text-primary-800 hover:underline" [class.line-through]="c.done" [class.opacity-60]="c.done">{{ c.label }}</a>
              </li>
            }
          </ul>
        </section>
      </div>
    }
  `,
})
export class KitchenDashboardComponent implements OnInit {
  session = inject(SessionService);
  private portal = inject(KitchenPortalService);
  private notify = inject(NotifyService);

  loading = signal(true);
  counts = signal({ pending: 0, active: 0, meals: 0 });
  latest = signal<Order[]>([]);

  checklist = computed(() => {
    const k = this.session.kitchen();
    return [
      { label: 'إضافة شعار المطبخ', done: !!k?.profilePicture?.url, link: '/kitchen/profile' },
      { label: 'إضافة صورة الغلاف', done: !!k?.coverImage?.url, link: '/kitchen/profile' },
      { label: 'إضافة العنوان والمدينة', done: !!(k?.location?.address && k?.location?.city), link: '/kitchen/profile' },
      { label: 'كتابة وصف للمطبخ', done: !!(k?.description_ar || k?.description_en), link: '/kitchen/profile' },
      { label: 'إضافة وجبة واحدة على الأقل', done: this.counts().meals > 0, link: '/kitchen/meals' },
    ];
  });
  progress = computed(() => {
    const list = this.checklist();
    return Math.round((list.filter(c => c.done).length / list.length) * 100);
  });

  ngOnInit(): void {
    forkJoin({
      pending: this.portal.orders({ status: 'pending', per_page: 1 }),
      accepted: this.portal.orders({ status: 'accepted', per_page: 1 }),
      preparing: this.portal.orders({ status: 'preparing', per_page: 1 }),
      ready: this.portal.orders({ status: 'ready', per_page: 1 }),
      latest: this.portal.orders({ per_page: 5 }),
      meals: this.portal.myMeals({ per_page: 1 }),
    }).subscribe({
      next: r => {
        this.counts.set({
          pending: total(r.pending),
          active: total(r.accepted) + total(r.preparing) + total(r.ready),
          meals: total(r.meals),
        });
        this.latest.set(r.latest.items);
        this.loading.set(false);
      },
      error: err => { this.notify.error(err); this.loading.set(false); },
    });
  }

  onUpdated(order: Order): void {
    this.latest.update(list => list.map(o => (o._id === order._id ? order : o)));
  }
}
