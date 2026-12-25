import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService, SessionService } from '../../../../libs';
import { AdminDashboard, AdminGrowth, DeltaValue, GrowthPeriod } from '../../../../libs/models/api.models';
import { formatCount } from '../../../../libs/utils/arabic-dates';
import { DashIconComponent } from '../../../shared/dash-icon.component';
import { DASH_CARD, DASH_UI } from '../../../shared/dash-ui.components';
import { REFERRAL_LABELS, TILE_GRADIENTS, exportRows, meetupCover, meetupStateBadge, shortDate } from '../../../shared/dash-utils';
import { GrowthChartComponent } from './growth-chart.component';

type Recent = AdminDashboard['recent_meetups'][number];

interface Kpi {
  key: keyof AdminDashboard['cards'];
  label: string;
  caption: string;
  iconBg: string;
  iconFg: string;
}

const KPIS: Kpi[] = [
  { key: 'volunteers', label: 'المتطوعون', caption: 'مقارنةً بالشهر الماضي', iconBg: '#EFF6F2', iconFg: '#37624D' },
  { key: 'completed_meetups', label: 'التجمعات المنجزة', caption: 'منذ بداية العام', iconBg: '#DDEEE6', iconFg: '#4A8266' },
  { key: 'organizers', label: 'المنظمون', caption: 'منظم نشط', iconBg: '#F5F0D8', iconFg: '#91843B' },
  { key: 'attendees', label: 'مجموع الحاضرين', caption: 'عبر جميع التجمعات', iconBg: '#DDEEE6', iconFg: '#4A8266' },
];

const SOURCE_COLORS = ['#37624D', '#4A8266', '#C4B76E', '#DDD8C4'];

@Component({
  selector: 'app-admin-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ...DASH_UI, DashIconComponent, GrowthChartComponent],
  template: `
    <dash-page-head size="xl" [title]="'مرحباً، ' + firstName() + ' 👋'" subtitle="إليك نظرة شاملة على أداء منظومة التجمعات اليوم">
      <dash-export-menu [disabled]="!data()" (export)="export($event)" />
    </dash-page-head>

    @if (error()) {
      <dash-error class="mt-5" [message]="error()" (retry)="load()" />
    }

    <!-- KPI cards -->
    <section class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="المؤشرات الرئيسية">
      @if (data(); as d) {
        @for (k of kpis; track k.key) {
          <article [class]="card + ' flex min-h-[156px] flex-col p-5'">
            <div class="flex items-end justify-start gap-0" dir="ltr">
              <span class="grid h-9 w-9 place-items-center rounded-xl" [style.background]="k.iconBg" [style.color]="k.iconFg">
                <dash-icon name="kpi-user" [size]="36" />
              </span>
              <span class="rounded-[40px] px-[9px] py-[3px] text-[11px] font-bold leading-4" dir="ltr"
                [class]="(d.cards[k.key].delta_pct ?? 0) < 0 ? 'bg-[#FEF2F2] text-[#E53935]' : 'bg-primary-50 text-primary-700'">{{ delta(d.cards[k.key]) }}</span>
            </div>
            <p class="pt-3 text-[28px] font-extrabold leading-7 text-ink-dash">{{ count(d.cards[k.key].value) }}</p>
            <p class="pt-0.5 text-[13px] font-bold leading-5 text-ink-dash">{{ k.label }}</p>
            <p class="pt-px text-[11px] leading-4 text-[#7A9E8A]">{{ k.caption }}</p>
          </article>
        }
      } @else if (loading()) {
        @for (k of kpis; track k.key) { <dash-skel class="h-[156px]" /> }
      }
    </section>

    <!-- this month · growth · distribution -->
    <section class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      @if (data(); as d) {
        <!-- this month (green) -->
        <article class="relative flex min-h-[220px] xl:min-h-[324px] flex-col justify-between overflow-hidden rounded-[24px] border-[0.67px] border-[rgba(55,98,77,0.09)] p-[25px] text-white shadow-[0_8px_32px_rgba(55,98,77,0.13)] md:col-span-2 xl:col-span-1"
          style="background: linear-gradient(145deg, #254133 0%, #37624D 100%)">
          <span class="pointer-events-none absolute -left-[49px] -top-[49px] h-[180px] w-[180px] rounded-full bg-white/5" aria-hidden="true"></span>
          <div class="relative">
            <span class="inline-flex items-center gap-2 rounded-full bg-white/[0.12] px-3 py-1 text-[11px] font-medium leading-4 text-white/85">
              <span class="h-1.5 w-1.5 rounded-full bg-secondary-400"></span> هذا الشهر
            </span>
            <p class="mt-[13px] text-[40px] font-extrabold leading-10" dir="ltr" style="text-align: right">+{{ count(d.new_volunteers_this_month) }}</p>
            <p class="pt-1 text-[14px] font-medium leading-[21px] text-white/75">متطوع جديد انضم</p>
          </div>
          <div class="relative flex items-center justify-between gap-3">
            <div>
              <p class="text-[18px] font-bold leading-[27px]" dir="ltr" style="text-align: right">{{ arrow(d.new_volunteers_delta_pct) }} {{ abs(d.new_volunteers_delta_pct) }}</p>
              <p class="text-[11px] leading-4 text-white/55">نمو مقارنةً بالشهر الماضي</p>
            </div>
            <a routerLink="/admin/volunteers" class="rounded-[40px] bg-secondary-400 px-4 py-[7px] text-[12px] font-bold leading-[18px] text-ink transition hover:bg-secondary-300">عرض التفاصيل</a>
          </div>
        </article>

        <!-- growth -->
        <article [class]="card + ' flex min-h-[324px] flex-col p-5'">
          <div class="flex items-center justify-between gap-3">
            <div>
              <h2 class="text-[15px] font-bold leading-[22px] text-ink-dash">نمو المتطوعين</h2>
              <p class="text-[11px] leading-4 text-[#7A9E8A]">عدد المتطوعين الجدد</p>
            </div>
            <div class="flex items-center rounded-[40px] bg-[#F7F4EA] p-[3px]" role="tablist" aria-label="الفترة">
              @for (p of periods; track p.value) {
                <button type="button" role="tab" [attr.aria-selected]="period() === p.value" (click)="setPeriod(p.value)"
                  class="rounded-[40px] px-[11px] py-1 text-[11px] leading-4 transition"
                  [class]="period() === p.value ? 'bg-dash-nav-active font-bold text-white' : 'font-medium text-primary-700 hover:text-primary-900'">{{ p.label }}</button>
              }
            </div>
          </div>
          <div class="relative flex flex-1 items-start justify-center pt-4">
            @if (growth(); as g) {
              <growth-chart class="w-full max-w-[420px]" [labels]="g.labels" [values]="g.values" />
            } @else {
              <dash-skel class="h-[114px] w-full !rounded-xl !border-0 !bg-[#F7F4EA]" />
            }
            @if (growthError()) {
              <p class="absolute inset-0 grid place-items-center text-[12px] text-[#A44A45]">تعذّر تحميل الرسم البياني</p>
            }
          </div>
        </article>

        <!-- distribution donut -->
        <article [class]="card + ' flex min-h-[324px] flex-col p-5'">
          <h2 class="text-[15px] font-bold leading-[22px] text-ink-dash">توزيع المتطوعين</h2>
          <p class="pt-1 text-[11px] leading-4 text-[#7A9E8A]">حسب الحالة</p>
          <div class="flex flex-1 flex-col items-center gap-3 pt-3.5">
            <div class="relative h-[136px] w-[136px]">
              <svg viewBox="0 0 136 136" class="h-full w-full -rotate-90" role="img" [attr.aria-label]="donutLabel()">
                <circle cx="68" cy="68" r="44" fill="none" stroke="#F7F4EA" stroke-width="16" />
                @for (s of donut(); track s.key) {
                  <circle cx="68" cy="68" r="44" fill="none" [attr.stroke]="s.color" stroke-width="16"
                    [attr.stroke-dasharray]="s.dash" [attr.stroke-dashoffset]="s.offset" />
                }
              </svg>
              <div class="absolute inset-0 grid place-items-center text-center">
                <div>
                  <p class="text-[22px] font-extrabold leading-[22px] text-ink-dash" dir="ltr">{{ distPct('active') }}%</p>
                  <p class="text-[10px] font-medium leading-[15px] text-[#7A9E8A]">نشط</p>
                </div>
              </div>
            </div>
            <ul class="mt-auto w-full space-y-3">
              @for (s of legend; track s.key) {
                <li class="flex items-center justify-between">
                  <span class="flex items-center gap-2 text-[12px] font-medium leading-[18px] text-primary-600">
                    <span class="h-2 w-2 rounded-full" [style.background]="s.color"></span>{{ s.label }}
                  </span>
                  <span class="text-[12px] font-bold leading-[18px] text-ink-dash" dir="ltr">{{ distPct(s.key) }}%</span>
                </li>
              }
            </ul>
          </div>
        </article>
      } @else if (loading()) {
        <dash-skel class="h-[324px] md:col-span-2 xl:col-span-1" /><dash-skel class="h-[324px]" /><dash-skel class="h-[324px]" />
      }
    </section>

    <!-- recent meetups · referral sources -->
    @if (data(); as d) {
      <section class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div class="flex flex-col gap-4 xl:col-span-2">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-[15px] font-bold leading-[22px] text-ink-dash">التجمعات الحديثة</h2>
              <p class="text-[11px] leading-4 text-[#7A9E8A]">آخر التجمعات المسجّلة</p>
            </div>
            <a routerLink="/admin/meetups" class="rounded-[40px] bg-primary-50 px-[15px] py-[7px] text-[12px] font-bold leading-[18px] text-primary-700 transition hover:bg-primary-100">عرض الكل</a>
          </div>
          @for (m of d.recent_meetups; track m._id; let i = $index) {
            <a routerLink="/admin/meetups" [queryParams]="{ q: m.title_ar || m.title_en }" [class]="card + ' flex min-h-[130px] overflow-hidden transition hover:shadow-[0_8px_28px_rgba(55,98,77,0.12)]'">
              <div class="relative flex w-[100px] shrink-0 flex-col items-center justify-center gap-2" [style.background]="tile(i)">
                @if (cover(m); as c) {
                  <img [src]="c" alt="" class="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                  <span class="absolute inset-0 bg-gradient-to-t from-[#254133]/80 to-transparent"></span>
                } @else {
                  <dash-icon name="pin" [size]="28" class="relative text-white" />
                }
                <span class="relative mt-auto px-1 pb-3 text-center text-[10px] font-medium leading-[15px] text-white/80" [class.mt-0]="!cover(m)" [class.pb-0]="!cover(m)">{{ m.governorate || m.city_ar }}</span>
                <dash-badge class="absolute right-2 top-2.5" [tone]="badge(m).tone">{{ badge(m).label }}</dash-badge>
              </div>
              <div class="flex min-w-0 flex-1 flex-col justify-between p-4">
                <div>
                  <h3 class="truncate text-[14px] font-bold leading-[18px] text-ink-dash">{{ m.title_ar || m.title_en }}</h3>
                  <p class="flex items-center gap-1.5 pt-[3px] text-[11px] leading-4 text-[#7A9E8A]">
                    <span class="truncate">{{ m.owner_name || '—' }}</span><dash-icon name="user-xs" [size]="11" />
                  </p>
                </div>
                <p class="flex flex-wrap items-center gap-2 pt-2 text-[11px] leading-4 text-[#7A9E8A]">
                  @if (m.target_meals) {
                    <span class="rounded-[40px] bg-primary-600/[0.07] px-2 py-0.5 text-[10px] font-medium leading-[15px]">{{ m.target_meals }} وجبة</span>
                  }
                  <span class="font-medium text-primary-700">{{ m.attendees_count ?? m.number_of_attendees ?? 0 }} حاضر</span>
                  <span>·</span>
                  <span>{{ date(m.date) }}</span>
                  <dash-icon name="calendar-xs" [size]="11" />
                </p>
              </div>
            </a>
          } @empty {
            <p [class]="card + ' p-8 text-center text-[13px] text-[#7A9E8A]'">لا توجد تجمعات بعد</p>
          }
        </div>

        <article [class]="card + ' h-fit p-5'">
          <h2 class="text-[14px] font-bold leading-[21px] text-ink-dash">مصادر الزوار</h2>
          <p class="pt-1 text-[11px] leading-4 text-[#7A9E8A]">من أين جاء المتطوع؟</p>
          <ul class="flex flex-col gap-4 pt-4">
            @for (s of d.referral_sources; track s.source; let i = $index) {
              <li>
                <div class="flex items-center justify-between text-[11px] leading-4">
                  <span class="font-medium text-primary-600">{{ sourceLabel(s.source) }}</span>
                  <span class="font-bold text-ink-dash" dir="ltr">{{ round(s.pct) }}%</span>
                </div>
                <div class="mt-1.5 h-[5px] overflow-hidden rounded-full bg-[#F7F4EA]" dir="ltr" role="progressbar" [attr.aria-valuenow]="round(s.pct)" aria-valuemin="0" aria-valuemax="100" [attr.aria-label]="sourceLabel(s.source)">
                  <div class="h-full rounded-full transition-[width] duration-500" [style.width.%]="s.pct" [style.background]="sourceColor(i)"></div>
                </div>
              </li>
            } @empty {
              <li class="py-4 text-center text-[12px] text-[#7A9E8A]">لا توجد بيانات بعد</li>
            }
          </ul>
        </article>
      </section>
    }
  `,
})
export class AdminHomeComponent implements OnInit {
  private admin = inject(AdminService);
  private session = inject(SessionService);

  readonly card = DASH_CARD;
  readonly kpis = KPIS;
  readonly periods: { value: GrowthPeriod; label: string }[] = [
    { value: 'yearly', label: 'سنوي' },
    { value: 'monthly', label: 'شهري' },
    { value: 'weekly', label: 'أسبوعي' },
  ];
  readonly legend = [
    { key: 'active' as const, label: 'نشط', color: '#37624D' },
    { key: 'inactive' as const, label: 'غير نشط', color: '#C4B76E' },
    { key: 'blacklisted' as const, label: 'قائمة سوداء', color: '#E53935' },
  ];

  data = signal<AdminDashboard | null>(null);
  loading = signal(true);
  error = signal('');
  period = signal<GrowthPeriod>('weekly');
  growth = signal<AdminGrowth | null>(null);
  growthError = signal(false);

  firstName = computed(() => (this.session.user()?.name ?? '').trim().split(/\s+/)[0] || '');

  private distTotal = computed(() => {
    const d = this.data()?.distribution;
    return d ? d.active + d.inactive + d.blacklisted : 0;
  });

  donut = computed(() => {
    const d = this.data()?.distribution;
    const total = this.distTotal();
    if (!d || !total) return [];
    const c = 2 * Math.PI * 44;
    let acc = 0;
    return this.legend
      .map(s => {
        const len = (d[s.key] / total) * c;
        const seg = { key: s.key, color: s.color, dash: `${Math.max(len - (len > 4 ? 2 : 0), 0)} ${c}`, offset: -acc };
        acc += len;
        return { ...seg, len };
      })
      .filter(s => s.len > 0);
  });

  donutLabel = computed(() => this.legend.map(s => `${s.label} ${this.distPct(s.key)}%`).join('، '));

  ngOnInit(): void {
    this.load();
    this.loadGrowth();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.admin.dashboard().subscribe({
      next: d => { this.data.set(d); this.loading.set(false); },
      error: (e: { message?: string }) => { this.error.set(e?.message || 'تعذّر تحميل لوحة المؤشرات.'); this.loading.set(false); },
    });
  }

  setPeriod(p: GrowthPeriod): void {
    if (p === this.period()) return;
    this.period.set(p);
    this.loadGrowth();
  }

  private loadGrowth(): void {
    this.growth.set(null);
    this.growthError.set(false);
    this.admin.growth(this.period()).subscribe({
      next: g => this.growth.set(g),
      error: () => { this.growthError.set(true); this.growth.set({ labels: [], values: [], total: 0, delta_pct: null }); },
    });
  }

  distPct(key: 'active' | 'inactive' | 'blacklisted'): number {
    const t = this.distTotal();
    return t ? Math.round(((this.data()?.distribution[key] ?? 0) / t) * 100) : 0;
  }

  count(v: number | null | undefined): string {
    return formatCount(v ?? 0);
  }

  delta(v: DeltaValue): string {
    if (v.delta_pct === null || v.delta_pct === undefined) return '—';
    const r = Math.round(v.delta_pct);
    return `${r < 0 ? '↓' : '↑'} ${r > 0 ? '+' : ''}${r}%`;
  }

  arrow(v: number | null): string {
    return (v ?? 0) < 0 ? '↓' : '↑';
  }

  abs(v: number | null): string {
    return v === null || v === undefined ? '—' : `${Math.abs(Math.round(v))}%`;
  }

  round(v: number): number {
    return Math.round(v);
  }

  sourceLabel(s: string): string {
    return REFERRAL_LABELS[s] ?? s;
  }

  sourceColor(i: number): string {
    return SOURCE_COLORS[i % SOURCE_COLORS.length];
  }

  tile(i: number): string {
    return TILE_GRADIENTS[i % TILE_GRADIENTS.length];
  }

  cover(m: Recent): string | null {
    return meetupCover(m);
  }

  badge(m: Recent) {
    return meetupStateBadge(m.state);
  }

  date(d: string): string {
    return shortDate(d);
  }

  export(kind: 'excel' | 'pdf'): void {
    const d = this.data();
    if (!d) return;
    const rows: { section: string; item: string; value: string | number }[] = [
      ...KPIS.map(k => ({ section: 'المؤشرات', item: k.label, value: d.cards[k.key].value })),
      { section: 'المؤشرات', item: 'متطوعون جدد هذا الشهر', value: d.new_volunteers_this_month },
      ...this.legend.map(s => ({ section: 'توزيع المتطوعين', item: s.label, value: d.distribution[s.key] })),
      ...d.referral_sources.map(s => ({ section: 'مصادر الزوار', item: this.sourceLabel(s.source), value: `${s.count} (${Math.round(s.pct)}%)` })),
      ...d.recent_meetups.map(m => ({ section: 'التجمعات الحديثة', item: m.title_ar || m.title_en || '', value: `${this.badge(m).label} · ${this.date(m.date)} · ${m.attendees_count ?? 0} حاضر` })),
    ];
    exportRows(kind, 'لوحة المؤشرات', 'dashboard', rows, [
      { header: 'القسم', value: r => r.section },
      { header: 'البند', value: r => r.item },
      { header: 'القيمة', value: r => r.value },
    ]);
  }
}
