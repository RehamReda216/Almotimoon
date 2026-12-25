import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { KitchenPortalService, NotifyService, Order, SessionService } from '../../../../libs';
import { DsEmptyStateComponent, ProgressBarComponent } from '../../../../libs/ui/design/display/display.components';
import { IconComponent } from '../../../../libs/ui/design/icons/icon.component';
import { formatCount } from '../../../../libs/utils/arabic-dates';
import { DASH_CARD, DashErrorComponent, DashPageHeadComponent, DashSkeletonComponent } from '../../../shared/dash-ui.components';
import { KitchenOrderCardComponent } from '../../components/kitchen-order-card.component';

const total = (r: { items: unknown[]; pagination: { total: number } | null }) => r.pagination?.total ?? r.items.length;

@Component({
  selector: 'app-kitchen-dashboard',
  standalone: true,
  imports: [RouterLink, KitchenOrderCardComponent, DashPageHeadComponent, DashSkeletonComponent, DashErrorComponent,
    IconComponent, DsEmptyStateComponent, ProgressBarComponent],
  template: `
    <dash-page-head size="xl" [title]="'مرحباً، ' + (session.kitchen()?.name_ar || session.kitchen()?.name_en || '') + ' 👋'"
      subtitle="شكراً لمشاركتكم في إطعام المحتاجين" />

    @if (loading()) {
      <div class="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        @for (i of [1, 2, 3, 4]; track i) { <dash-skel class="h-[156px]" /> }
      </div>
      <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <dash-skel class="h-72 xl:col-span-2" /><dash-skel class="h-72" />
      </div>
    } @else if (error()) {
      <dash-error class="mt-5" (retry)="load()" />
    } @else {
      <div class="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        @for (s of stats(); track s.label) {
          <a [routerLink]="s.link" [class]="card + ' block p-5 transition hover:-translate-y-0.5 hover:shadow-[0_8px_28px_rgba(55,98,77,0.12)]'">
            <span class="grid h-9 w-9 place-items-center rounded-xl" [style.background]="s.tint" [style.color]="s.color">
              <app-icon [name]="s.icon" [size]="18" />
            </span>
            <p class="pt-3 text-[28px] font-extrabold leading-7 text-ink-dash">{{ s.value }}</p>
            <p class="pt-1 text-[13px] font-bold leading-5 text-ink-dash">{{ s.label }}</p>
            <p class="text-[11px] leading-4 text-[#7A9E8A]">{{ s.caption }}</p>
          </a>
        }
      </div>

      <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section class="xl:col-span-2">
          <div class="mb-3 flex items-center justify-between">
            <div>
              <h2 class="text-[15px] font-bold leading-[22px] text-ink-dash">أحدث الطلبات</h2>
              <p class="text-[11px] text-[#7A9E8A]">آخر 5 طلبات وصلت لمطبخكم</p>
            </div>
            <a routerLink="/kitchen/orders" class="rounded-[40px] bg-primary-50 px-[15px] py-[7px] text-[12px] font-bold text-primary-700 hover:bg-primary-100">عرض الكل</a>
          </div>
          @if (!latest().length) {
            <div [class]="card"><app-ds-empty title="لا توجد طلبات بعد" text="ستظهر هنا الطلبات فور وصولها من المتطوعين." /></div>
          } @else {
            <div class="grid grid-cols-1 gap-4">
              @for (o of latest(); track o._id) {
                <app-kitchen-order-card [order]="o" (updated)="onUpdated($event)" />
              }
            </div>
          }
        </section>

        <section [class]="card + ' h-fit p-5'">
          <h2 class="text-[15px] font-bold leading-[22px] text-ink-dash">اكتمال الملف</h2>
          <p class="mb-4 text-[11px] text-[#7A9E8A]">ملف مكتمل يزيد ثقة المتطوعين بمطبخكم</p>
          <app-progress-bar [value]="progress()" [showValue]="true" label="نسبة الاكتمال" class="mb-4 block" />
          <ul class="space-y-2.5">
            @for (c of checklist(); track c.label) {
              <li class="flex items-center gap-2.5">
                <span class="grid h-5 w-5 shrink-0 place-items-center rounded-full"
                  [class]="c.done ? 'bg-primary-700 text-white' : 'border-[1.5px] border-[#DDD8C4] text-transparent'">
                  <app-icon name="check-sm" [size]="10" />
                </span>
                <a [routerLink]="c.link" class="text-[13px] text-ink-dash hover:underline" [class.line-through]="c.done" [class.opacity-60]="c.done">{{ c.label }}</a>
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

  readonly card = DASH_CARD;
  loading = signal(true);
  error = signal(false);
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

  stats = computed(() => {
    const c = this.counts();
    return [
      { label: 'طلبات جديدة', caption: 'بانتظار موافقتكم', value: formatCount(c.pending), icon: 'bell' as const, link: '/kitchen/orders', tint: '#F5F0D8', color: '#91843B' },
      { label: 'قيد التنفيذ', caption: 'مقبولة وجاري تحضيرها', value: formatCount(c.active), icon: 'clock' as const, link: '/kitchen/orders', tint: '#EFF6F2', color: '#37624D' },
      { label: 'الوجبات', caption: 'في قائمة مطبخكم', value: formatCount(c.meals), icon: 'utensils' as const, link: '/kitchen/meals', tint: '#DDEEE6', color: '#4A8266' },
      { label: 'إجمالي الطلبات', caption: 'منذ الانضمام', value: formatCount(this.session.kitchen()?.total_orders ?? 0), icon: 'trending-up' as const, link: '/kitchen/orders', tint: '#EFF6F2', color: '#37624D' },
    ];
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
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
      error: err => { this.notify.error(err); this.error.set(true); this.loading.set(false); },
    });
  }

  onUpdated(order: Order): void {
    this.latest.update(list => list.map(o => (o._id === order._id ? order : o)));
  }
}
