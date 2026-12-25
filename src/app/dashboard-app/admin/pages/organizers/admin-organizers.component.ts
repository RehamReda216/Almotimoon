import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AdminService, ConfirmService, NotifyService } from '../../../../libs';
import { AdminOrganizer } from '../../../../libs/models/api.models';
import { IconComponent } from '../../../../libs/ui/design/icons/icon.component';
import { DASH_CARD, DASH_UI, DashPill } from '../../../shared/dash-ui.components';
import { accountBadge, exportRows, pictureUrl } from '../../../shared/dash-utils';
import { ApplicationsPanelComponent } from './applications-panel.component';

type Tab = '' | 'active' | 'suspended' | 'applications';

/** Header / button colour per card (dash-owners). */
const COLORS = ['#37624D', '#4A8266', '#C4B76E', '#7DA58F', '#91843B'];

@Component({
  selector: 'app-admin-organizers',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...DASH_UI, IconComponent, ApplicationsPanelComponent],
  template: `
    <dash-page-head title="منظمو التجمعات" subtitle="بيانات التواصل السريع مع المنظمين">
      <dash-export-menu (export)="export($event)" />
    </dash-page-head>

    <div [class]="card + ' mt-5 px-5 pt-4'">
      @if (tab() !== 'applications') {
        <dash-search placeholder="ابحث عن منظِّم..." [value]="q()" (search)="onSearch($event)" />
      }
      <dash-filter-pills class="py-4" [options]="pills()" [value]="tab()" (changed)="setTab($any($event))" />
    </div>

    @if (tab() === 'applications') {
      <applications-panel #apps class="mt-5" (pendingChanged)="loadPending()" />
    } @else {
      @if (error()) {
        <dash-error class="mt-5" [message]="error()" (retry)="load()" />
      }
      <div class="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        @for (o of items(); track o._id; let i = $index) {
          <article [class]="card + ' flex flex-col overflow-hidden'" dir="ltr">
            <!-- coloured header -->
            <div class="relative h-[60px] shrink-0" [style.background]="'linear-gradient(135deg,' + color(i) + ' 0%,' + color(i) + 'cc 100%)'">
              @if (o.account_status === 'active') {
                <button type="button" (click)="suspend(o)" [attr.aria-label]="'توقيف ' + o.name" title="توقيف المنظم"
                  class="absolute left-4 top-4 z-10 grid h-[30px] w-[30px] place-items-center rounded-full border-[1.33px] border-white/30 bg-white/[0.22] text-[14px] font-bold leading-[21px] text-white backdrop-blur-md transition hover:bg-white/40">✕</button>
              } @else {
                <button type="button" (click)="activate(o)" [attr.aria-label]="'إعادة تفعيل ' + o.name" title="إعادة التفعيل"
                  class="absolute left-4 top-4 z-10 grid h-[30px] w-[30px] place-items-center rounded-full border-[1.33px] border-white/30 bg-white/[0.22] text-white backdrop-blur-md transition hover:bg-white/40">
                  <app-icon name="arrow-path" [size]="15" [stroke]="2" />
                </button>
              }
              <div class="absolute right-[17px] top-4 flex h-[52px] w-[52px] flex-col items-center justify-center rounded-full border-[1.33px] border-white/30 bg-white/[0.18] text-white backdrop-blur-md">
                <span class="text-[18px] font-extrabold leading-[18px]">{{ o.meetups_count }}</span>
                <span class="text-[8px] font-medium leading-3 tracking-[0.24px] text-white/80">تجمع</span>
              </div>
            </div>
            <!-- avatar -->
            <div class="relative h-8 px-5">
              <div class="absolute -top-8 left-5">
                <dash-avatar class="border-[2.67px] border-white" [name]="o.name" [src]="pic(o)" [size]="64"
                  [gradient]="'linear-gradient(145deg,' + color(i) + ' 0%,' + color(i) + 'ba 100%)'" [style.box-shadow]="'0 6px 20px ' + color(i) + '45'" />
              </div>
            </div>
            <div class="px-5 pb-3.5 pt-2.5" dir="rtl">
              <p class="truncate text-left text-[15px] font-bold leading-[22px] text-ink-dash">{{ o.name }}</p>
              <div class="flex items-center justify-end gap-2 pt-1">
                <dash-badge [tone]="status(o).tone">{{ status(o).label }}</dash-badge>
                <span class="h-[3px] w-[3px] rounded-full bg-[#DDD8C4]"></span>
                <span class="text-[12px] leading-[18px] text-[#7A9E8A]">{{ o.title || 'منظّم تجمعات' }}</span>
              </div>
            </div>
            <div class="mx-5 h-px bg-[rgba(55,98,77,0.09)]"></div>
            <div class="flex flex-col gap-2.5 px-5 py-3.5">
              <a [href]="o.phone_number ? 'tel:' + o.phone_number : null" class="flex items-center gap-2.5 text-[12px] font-medium leading-[18px] text-ink hover:text-primary-700">
                <span class="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-lg bg-primary-50 text-primary-700"><dash-icon name="phone" [size]="13" /></span>
                <span class="truncate">{{ o.phone_number || '—' }}</span>
              </a>
              <a [href]="o.email ? 'mailto:' + o.email : null" class="flex items-center gap-2.5 text-[12px] font-medium leading-[18px] text-ink hover:text-primary-700">
                <span class="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-lg bg-primary-50 text-primary-700"><dash-icon name="mail" [size]="30" /></span>
                <span class="truncate">{{ o.email || '—' }}</span>
              </a>
            </div>
            <div class="mt-auto px-5 pb-[18px]">
              <a [href]="o.phone_number ? 'tel:' + o.phone_number : null" [attr.aria-disabled]="!o.phone_number" dir="rtl"
                class="flex h-10 items-center justify-center gap-1.5 rounded-xl text-[13px] font-bold leading-5 text-white transition hover:brightness-105"
                [class.pointer-events-none]="!o.phone_number" [class.opacity-60]="!o.phone_number"
                [style.background]="'linear-gradient(135deg,' + color(i) + ' 0%,' + color(i) + 'de 100%)'" [style.box-shadow]="'0 4px 12px ' + color(i) + '45'">
                <span>اتصل الآن</span><dash-icon name="phone" [size]="13" />
              </a>
            </div>
          </article>
        } @empty {
          @if (loading()) {
            <dash-skel class="h-[323px]" /><dash-skel class="h-[323px]" /><dash-skel class="h-[323px]" />
          } @else if (!error()) {
            <p [class]="card + ' p-10 text-center text-[13px] text-[#7A9E8A] md:col-span-2 xl:col-span-3'">لا يوجد منظمون مطابقون</p>
          }
        }
      </div>
    }
  `,
})
export class AdminOrganizersComponent implements OnInit {
  private admin = inject(AdminService);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);
  private route = inject(ActivatedRoute);
  private apps = viewChild<ApplicationsPanelComponent>('apps');

  readonly card = DASH_CARD;
  items = signal<AdminOrganizer[]>([]);
  loading = signal(true);
  error = signal('');
  q = signal('');
  tab = signal<Tab>('');
  counts = signal<{ all: number | null; active: number | null; suspended: number | null; pending: number | null }>({ all: null, active: null, suspended: null, pending: null });

  pills = computed<DashPill[]>(() => {
    const c = this.counts();
    return [
      { value: '', label: 'الكل', count: c.all },
      { value: 'active', label: 'نشط', count: c.active },
      { value: 'suspended', label: 'غير نشط', count: c.suspended },
      { value: 'applications', label: 'طلبات الانضمام', count: c.pending },
    ];
  });

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap.get('q');
    if (q) this.q.set(q);
    if (this.route.snapshot.queryParamMap.get('tab') === 'applications') this.tab.set('applications');
    this.loadCounts();
    this.loadPending();
    if (this.tab() !== 'applications') this.load();
  }

  private loadCounts(): void {
    const q = this.q() || undefined;
    const one = (status?: 'active' | 'suspended') => this.admin.organizers({ q, status, limit: 1 }).pipe(catchError(() => of(null)));
    forkJoin([one(), one('active'), one('suspended')]).subscribe(([all, a, s]) => {
      const t = (r: typeof all) => (r ? r.pagination?.total ?? r.items.length : null);
      this.counts.update(c => ({ ...c, all: t(all), active: t(a), suspended: t(s) }));
    });
  }

  loadPending(): void {
    this.admin.applications({ status: 'pending', limit: 1 }).subscribe({
      next: r => this.counts.update(c => ({ ...c, pending: r.pagination?.total ?? r.items.length })),
      error: () => undefined,
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.items.set([]);
    const t = this.tab();
    const status = t === 'active' || t === 'suspended' ? t : undefined;
    this.admin.organizers({ q: this.q() || undefined, status, limit: 60 }).subscribe({
      next: r => { this.items.set(r.items); this.loading.set(false); },
      error: (e: { message?: string }) => { this.error.set(e?.message || 'تعذّر تحميل المنظمين.'); this.loading.set(false); },
    });
  }

  onSearch(q: string): void {
    this.q.set(q);
    this.loadCounts();
    this.load();
  }

  setTab(t: Tab): void {
    this.tab.set(t);
    if (t !== 'applications') this.load();
  }

  async suspend(o: AdminOrganizer): Promise<void> {
    const ok = await this.confirm.ask({ title: 'تأكيد التوقيف', message: 'هل أنت متأكد من توقيف نشاط هذا المنظم؟', description: o.name, confirmText: 'تأكيد', cancelText: 'تراجع', danger: true, icon: 'user-x' });
    if (ok) this.setStatus(o, 'suspended', 'تم توقيف المنظم');
  }

  async activate(o: AdminOrganizer): Promise<void> {
    const ok = await this.confirm.ask({ title: 'إعادة التفعيل', message: 'هل تريد إعادة تفعيل نشاط هذا المنظم؟', description: o.name, confirmText: 'تأكيد', cancelText: 'تراجع' });
    if (ok) this.setStatus(o, 'active', 'تم تفعيل المنظم');
  }

  private setStatus(o: AdminOrganizer, status: 'active' | 'suspended', msg: string): void {
    this.admin.setUserStatus(o._id, status).subscribe({
      next: () => { this.notify.success(msg); this.loadCounts(); this.load(); },
      error: err => this.notify.error(err),
    });
  }

  color(i: number): string {
    return COLORS[i % COLORS.length];
  }

  status(o: AdminOrganizer) {
    return o.account_status === 'active' ? { label: 'نشط', tone: 'green' as const } : accountBadge(o.account_status).tone === 'red' ? { label: 'غير نشط', tone: 'red' as const } : accountBadge(o.account_status);
  }

  pic(o: AdminOrganizer): string | null {
    return pictureUrl(o.profilePicture);
  }

  export(kind: 'excel' | 'pdf'): void {
    if (this.tab() === 'applications') {
      this.apps()?.export(kind);
      return;
    }
    exportRows(kind, 'منظمو التجمعات', 'organizers', this.items(), [
      { header: 'الاسم', value: o => o.name },
      { header: 'المسمى', value: o => o.title ?? '' },
      { header: 'الهاتف', value: o => o.phone_number ?? '' },
      { header: 'البريد الإلكتروني', value: o => o.email ?? '' },
      { header: 'عدد التجمعات', value: o => o.meetups_count },
      { header: 'الحالة', value: o => this.status(o).label },
    ]);
  }
}
