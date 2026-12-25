import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AdminService, ConfirmService, NotifyService, UsersService } from '../../../../libs';
import { AdminVolunteer, LeaderboardEntry } from '../../../../libs/models/api.models';
import { gregorianDate } from '../../../../libs/utils/arabic-dates';
import { DASH_CARD, DASH_UI, DashPill } from '../../../shared/dash-ui.components';
import { DASH_GRADIENTS, REFERRAL_LABELS, accountBadge, exportRows, pictureUrl } from '../../../shared/dash-utils';
import { FeedbackPanelComponent } from './feedback-panel.component';
import { VolunteerDialogComponent } from './volunteer-dialog.component';

type Status = '' | 'active' | 'inactive' | 'blacklisted';
const PAGE = 12;

@Component({
  selector: 'app-admin-volunteers',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...DASH_UI, FeedbackPanelComponent, VolunteerDialogComponent],
  template: `
    <dash-page-head title="المتطوعون" subtitle="إدارة قاعدة المتطوعين وتتبع مشاركتهم">
      <dash-export-menu [disabled]="!items().length" (export)="export($event)" />
    </dash-page-head>

    <!-- podium (top 3) -->
    <section class="mt-5 grid grid-cols-1 gap-4 pt-2 md:grid-cols-3" aria-label="أعلى المتطوعين نقاطًا">
      @if (podiumLoading()) {
        <dash-skel class="h-[399px]" /><dash-skel class="h-[399px]" /><dash-skel class="h-[399px]" />
      } @else {
        @for (p of podium(); track p.entry._id) {
          @if (p.place === 1) {
            <article class="order-first flex min-h-[399px] flex-col items-center gap-3 rounded-[24px] px-4 py-7 text-center shadow-[0_16px_48px_rgba(196,183,110,0.45)] md:order-none md:-translate-y-3"
              style="background: linear-gradient(160deg, #F5E9B8 0%, #E8D07A 45%, #D4B84A 100%)">
              <span class="text-[36px] leading-[54px]" aria-hidden="true">🏆</span>
              <dash-avatar [name]="p.entry.name" [src]="pic(p.entry)" [size]="96" class="border-[2.67px] border-white/80 shadow-[0_10px_30px_rgba(55,98,77,0.33)]" />
              <div>
                <p class="text-[16px] font-bold leading-6 text-ink-dash">{{ p.entry.name }}</p>
                <p class="pt-0.5 text-[12px] leading-[18px] text-[#7A9E8A]">{{ p.entry.title || 'متطوع' }}</p>
              </div>
              <p class="text-[44px] font-extrabold leading-[44px] text-[#7A4F00]">{{ p.entry.impact_points }}</p>
              <span class="rounded-[40px] bg-white/55 px-3.5 py-[3px] text-[11px] font-bold leading-4 text-[#5A3E00]">الأول</span>
              <dash-badge [tone]="statusOf(p.entry).tone">{{ statusOf(p.entry).label }}</dash-badge>
            </article>
          } @else {
            <article [class]="card + ' flex min-h-[399px] flex-col items-center gap-3 px-4 py-5 text-center'">
              <span class="text-[26px] leading-[39px]" aria-hidden="true">{{ p.place === 2 ? '🥈' : '🥉' }}</span>
              <dash-avatar [name]="p.entry.name" [src]="pic(p.entry)" [size]="68" [gradient]="p.place === 2 ? grad[1] : grad[2]"
                [class]="p.place === 2 ? 'shadow-[0_4px_14px_rgba(74,130,102,0.20)]' : 'shadow-[0_4px_14px_rgba(196,183,110,0.20)]'" />
              <div>
                <p class="text-[13px] font-bold leading-5 text-ink-dash">{{ p.entry.name }}</p>
                <p class="pt-0.5 text-[12px] leading-[18px] text-[#7A9E8A]">{{ p.entry.title || 'متطوع' }}</p>
              </div>
              <p class="text-[28px] font-extrabold leading-7 text-ink-dash">{{ p.entry.impact_points }}</p>
              <span class="rounded-[40px] px-3.5 py-[3px] text-[11px] font-bold leading-4 text-white"
                [style.background]="p.place === 2 ? 'linear-gradient(135deg,#B0B0B0 0%,#787878 100%)' : 'linear-gradient(135deg,#A0745C 0%,#7A5540 100%)'">{{ p.place === 2 ? 'الثاني' : 'الثالث' }}</span>
              <dash-badge [tone]="statusOf(p.entry).tone">{{ statusOf(p.entry).label }}</dash-badge>
            </article>
          }
        } @empty {
          <p [class]="card + ' p-8 text-center text-[13px] text-[#7A9E8A] md:col-span-3'">لا يوجد متطوعون في لوحة الصدارة بعد</p>
        }
      }
    </section>

    <!-- feedback panel (right) · list (left) -->
    <div class="mt-8 grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,400fr)_minmax(0,820fr)]">
      <feedback-panel class="xl:sticky xl:top-[78px]" (openVolunteer)="view($event)" />

      <div class="min-w-0">
        <div [class]="card + ' px-5 pt-4'">
          <dash-search placeholder="ابحث عن متطوع..." [value]="q()" (search)="onSearch($event)" />
          <dash-filter-pills class="py-4" [options]="pills()" [value]="status()" (changed)="setStatus($any($event))" />
        </div>

        @if (error()) {
          <dash-error class="mt-5" [message]="error()" (retry)="load(true)" />
        }

        <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (v of items(); track v._id; let i = $index) {
            <article [class]="card + ' flex min-h-[288px] flex-col items-center gap-2 px-3.5 py-[22px] text-center'">
              <span class="rounded-[40px] bg-[#F7F4EA] px-2.5 py-0.5 text-[11px] font-bold leading-4 text-[#7A9E8A]" dir="ltr">#{{ v.rank ?? i + 1 }}</span>
              <dash-avatar [name]="v.name" [src]="pic(v)" [size]="64" [gradient]="gradient(i)" class="shadow-[0_4px_14px_rgba(55,98,77,0.20)]" />
              <div class="min-w-0 max-w-full">
                <p class="truncate text-[13px] font-bold leading-5 text-ink-dash">{{ v.name }}</p>
                <p class="truncate pt-0.5 text-[11px] leading-4 text-[#7A9E8A]">{{ v.title || 'متطوع' }}</p>
              </div>
              <p class="text-[28px] font-extrabold leading-7 text-ink-dash">{{ v.impact_points ?? 0 }}</p>
              <dash-badge [tone]="statusOf(v).tone">{{ statusOf(v).label }}</dash-badge>
              <div class="flex items-center gap-1">
                <button type="button" (click)="remove(v)" class="rounded-[40px] bg-[#FEF2F2] px-3 py-[5px] text-[11px] font-medium leading-4 text-[#E53935] transition hover:bg-[#FDE2E2]" [attr.aria-label]="'حذف ' + v.name">حذف</button>
                <button type="button" (click)="view(v._id)" class="rounded-[40px] bg-primary-50 px-3 py-[5px] text-[11px] font-medium leading-4 text-primary-700 transition hover:bg-primary-100" [attr.aria-label]="'عرض ' + v.name">عرض</button>
              </div>
            </article>
          } @empty {
            @if (loading()) {
              @for (i of [1, 2, 3, 4, 5, 6]; track i) { <dash-skel class="h-[288px]" /> }
            } @else if (!error()) {
              <p [class]="card + ' p-10 text-center text-[13px] text-[#7A9E8A] sm:col-span-2 lg:col-span-3'">لا يوجد متطوعون مطابقون</p>
            }
          }
        </div>
        @if (hasMore()) {
          <button type="button" (click)="load(false)" [disabled]="loading()"
            class="mx-auto mt-5 block h-10 rounded-full bg-white px-8 text-[13px] font-bold text-primary-700 shadow-dash transition hover:bg-primary-50 disabled:opacity-60">
            {{ loading() ? 'جارٍ التحميل…' : 'تحميل المزيد' }}
          </button>
        }
      </div>
    </div>

    <volunteer-dialog [(open)]="dialogOpen" [volunteerId]="selectedId()" (changed)="refresh()" />
  `,
})
export class AdminVolunteersComponent implements OnInit {
  private admin = inject(AdminService);
  private users = inject(UsersService);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);
  private route = inject(ActivatedRoute);

  readonly card = DASH_CARD;
  readonly grad = DASH_GRADIENTS;

  leaders = signal<LeaderboardEntry[]>([]);
  podiumLoading = signal(true);
  items = signal<AdminVolunteer[]>([]);
  total = signal(0);
  loading = signal(true);
  error = signal('');
  q = signal('');
  status = signal<Status>('');
  counts = signal<Record<Status, number | null>>({ '': null, active: null, inactive: null, blacklisted: null });
  page = 1;
  dialogOpen = signal(false);
  selectedId = signal<string | null>(null);

  /** DOM order right → left: 2nd, 1st, 3rd (desktop); 1st first on mobile via order-first. */
  podium = computed(() => {
    const l = this.leaders();
    const out: { place: number; entry: LeaderboardEntry }[] = [];
    if (l[1]) out.push({ place: 2, entry: l[1] });
    if (l[0]) out.push({ place: 1, entry: l[0] });
    if (l[2]) out.push({ place: 3, entry: l[2] });
    return out;
  });

  pills = computed<DashPill[]>(() => {
    const c = this.counts();
    const list: DashPill[] = [
      { value: '', label: 'الكل', count: c[''] },
      { value: 'inactive', label: 'غير نشط', count: c.inactive },
      { value: 'active', label: 'نشط', count: c.active },
    ];
    if ((c.blacklisted ?? 0) > 0 || this.status() === 'blacklisted') list.push({ value: 'blacklisted', label: 'قائمة سوداء', count: c.blacklisted });
    return list;
  });

  hasMore = computed(() => this.items().length < this.total());

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap.get('q');
    if (q) this.q.set(q);
    this.loadPodium();
    this.loadCounts();
    this.load(true);
  }

  refresh(): void {
    this.loadPodium();
    this.loadCounts();
    this.load(true);
  }

  private loadPodium(): void {
    this.users.leaderboard(3).subscribe({
      next: l => { this.leaders.set(l); this.podiumLoading.set(false); },
      error: () => { this.leaders.set([]); this.podiumLoading.set(false); },
    });
  }

  private loadCounts(): void {
    const q = this.q() || undefined;
    const one = (status?: 'active' | 'inactive' | 'blacklisted') =>
      this.admin.volunteers({ q, status, limit: 1 }).pipe(catchError(() => of(null)));
    forkJoin([one(), one('active'), one('inactive'), one('blacklisted')]).subscribe(([all, a, i, b]) => {
      const t = (r: typeof all) => (r ? r.pagination?.total ?? r.items.length : null);
      this.counts.set({ '': t(all), active: t(a), inactive: t(i), blacklisted: t(b) });
    });
  }

  load(reset: boolean): void {
    if (reset) {
      this.page = 1;
      this.items.set([]);
    } else {
      this.page += 1;
    }
    this.loading.set(true);
    this.error.set('');
    this.admin.volunteers({ q: this.q() || undefined, status: this.status() || undefined, page: this.page, limit: PAGE }).subscribe({
      next: r => {
        this.items.update(list => (reset ? r.items : [...list, ...r.items]));
        this.total.set(r.pagination?.total ?? r.items.length);
        this.loading.set(false);
      },
      error: (e: { message?: string }) => { this.error.set(e?.message || 'تعذّر تحميل المتطوعين.'); this.loading.set(false); },
    });
  }

  onSearch(q: string): void {
    this.q.set(q);
    this.loadCounts();
    this.load(true);
  }

  setStatus(s: Status): void {
    this.status.set(s);
    this.load(true);
  }

  view(id: string): void {
    this.selectedId.set(id);
    this.dialogOpen.set(true);
  }

  async remove(v: AdminVolunteer): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'حذف المتطوع',
      message: `هل أنت متأكد من حذف حساب «${v.name}»؟`,
      description: 'سيتم حذف الحساب نهائيًا وإلغاء تسجيله من التجمعات.',
      confirmText: 'حذف',
      cancelText: 'تراجع',
      danger: true,
    });
    if (!ok) return;
    this.admin.deleteUser(v._id).subscribe({
      next: () => { this.notify.success('تم حذف المتطوع'); this.refresh(); },
      error: err => this.notify.error(err),
    });
  }

  statusOf(v: { account_status?: string; activity?: string }) {
    return accountBadge(v.account_status, v.activity);
  }

  pic(v: { profilePicture?: AdminVolunteer['profilePicture'] }): string | null {
    return pictureUrl(v.profilePicture);
  }

  gradient(i: number): string {
    return DASH_GRADIENTS[i % DASH_GRADIENTS.length];
  }

  export(kind: 'excel' | 'pdf'): void {
    exportRows(kind, 'المتطوعون', 'volunteers', this.items(), [
      { header: 'الترتيب', value: v => v.rank ?? '' },
      { header: 'الاسم', value: v => v.name },
      { header: 'البريد الإلكتروني', value: v => v.email },
      { header: 'الهاتف', value: v => v.phone_number ?? '' },
      { header: 'المحافظة', value: v => v.governorate ?? '' },
      { header: 'نقاط الأثر', value: v => v.impact_points ?? 0 },
      { header: 'الحالة', value: v => this.statusOf(v).label },
      { header: 'مصدر التعرف', value: v => (v.referral_source ? REFERRAL_LABELS[v.referral_source] ?? v.referral_source : '') },
      { header: 'تاريخ الانضمام', value: v => (v.createdAt ? gregorianDate(v.createdAt) : '') },
    ]);
  }
}
