import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import { Subject, catchError, forkJoin, map, of, switchMap, tap } from 'rxjs';
import { Meetup, MeetupQuery, OrganizerStats } from '../../../../libs/models/api.models';
import { SessionService } from '../../../../libs/services/session.service';
import { AuthService } from '../../../../libs/services/api/auth.service';
import { MeetupsService, MetadataService } from '../../../../libs/services/api/content.services';
import { OrganizerService } from '../../../../libs/services/api/community.services';
import { AppError } from '../../../../libs/utils/errors';
import {
  DsEmptyStateComponent, GatheringCardComponent, IconComponent, NotifyService, SegmentOption, SegmentedComponent,
  SelectFieldComponent, SelectOption, SkeletonComponent, StatsCardComponent, formatCount,
} from '../../../../libs/ui/design';
import { AttendanceSheetDialogComponent } from '../dialogs/attendance-sheet-dialog.component';
import { RegistrationsDialogComponent } from '../dialogs/registrations-dialog.component';
import { GuideEditorDialogComponent } from '../dialogs/guide-editor-dialog.component';
import { MeetupWizardDialogComponent } from '../dialogs/meetup-wizard-dialog.component';
import { ReviewsLogDialogComponent } from '../dialogs/reviews-log-dialog.component';
import { WhatsappLinkDialogComponent } from '../dialogs/whatsapp-link-dialog.component';
import { OrgConfirmDialogComponent } from '../dialogs/org-confirm-dialog.component';
import { OrgConfirmState } from '../workspace/confirm-state';
import { OrgEmailDialogComponent } from '../volunteers/org-email-dialog.component';
import { OrgFeedbackSectionComponent } from '../workspace/org-feedback-section.component';
import { OrgHeroComponent } from '../workspace/org-hero.component';

type Scope = 'mine' | 'others';
type StateFilter = 'all' | 'active' | 'completed';
type Sort = 'newest' | 'oldest' | 'date_asc';
type Counts = Record<'mine' | 'others' | 'all' | 'active' | 'completed', number | null>;

const STATE_PARAM: Record<StateFilter, string | undefined> = { all: undefined, active: 'upcoming,ongoing', completed: 'completed' };
const PER_PAGE = 2;

/**
 * Organizer (campaignOwner) workspace: org-1 (colleagues' meetups), org-2 (review requests), org-3 (my meetups),
 * org-t1..t4 (tablet), org-m1..m4 (mobile). Dialogs: org-d1, d3, d4, d5, d7–d13; menus org-c-box / org-c-frame317.
 */
@Component({
  selector: 'app-organizer-workspace',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule, RouterLink, IconComponent, StatsCardComponent, SegmentedComponent, SelectFieldComponent, GatheringCardComponent, SkeletonComponent,
    DsEmptyStateComponent, OrgHeroComponent, OrgFeedbackSectionComponent, MeetupWizardDialogComponent, AttendanceSheetDialogComponent,
    GuideEditorDialogComponent, WhatsappLinkDialogComponent, ReviewsLogDialogComponent, OrgEmailDialogComponent, OrgConfirmDialogComponent,
    RegistrationsDialogComponent,
  ],
  host: { class: 'block', '(document:click)': 'closeMenu()', '(document:keydown.escape)': 'closeMenu()', '(window:resize)': 'onResize()' },
  template: `
    <div class="mx-auto w-full max-w-[1180px] px-4 pb-20 pt-8 md:px-[27px] lg:px-0 lg:pt-[58px]">
      <app-org-hero [user]="user()" (editGuide)="guideOpen.set(true)" (editWhatsapp)="whatsappOpen.set(true)" />

      <!-- لوحة الأثر والإحصائيات -->
      <section aria-labelledby="org-stats-title">
        <div class="flex flex-col items-center gap-4 pt-[52px] md:flex-row md:items-end md:justify-between md:pt-8">
          <h2 id="org-stats-title" class="text-[22px] font-bold leading-[33px] text-primary-700 md:text-[26px] md:leading-[39px]">لوحة الأثر والإحصائيات</h2>
          <div class="flex w-full flex-row justify-center gap-2.5 md:w-auto md:gap-4">
            <button type="button" (click)="openCreate()"
              class="inline-flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary-700 px-2.5 text-[16px] md:px-[18px] font-bold leading-6 text-white transition hover:bg-primary-800 md:flex-none">
              <app-icon name="user-add" [size]="24" /> انشاء تجمع جديد
            </button>
            <a routerLink="/organizer/volunteers"
              class="ds-btn-secondary inline-flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-10 px-2.5 md:px-4 text-[16px] leading-6 text-success md:flex-none">
              <app-icon name="users" [size]="20" /> إدارة المتطوعين
            </a>
          </div>
        </div>
        <div class="grid grid-cols-1 gap-6 pt-8 md:grid-cols-3 md:gap-3 lg:gap-6 md:[&_span.flex-1]:!text-[20px] lg:[&_span.flex-1]:!text-[24px]">
          @if (stats(); as s) {
            <app-stats-card variant="raised" icon="calendar" label="التجمعات النشطة" [value]="fmt(s.active_meetups)" [caption]="s.meetups_this_week + ' لقاءات هذا الأسبوع'" />
            <app-stats-card variant="raised" icon="user" label="عدد المتطوعين" [value]="fmt(s.volunteers_count)" caption="---------------------------------" />
            <app-stats-card variant="raised" icon="clipboard-check" label="التجمعات المنجزة" [value]="fmt(s.completed_meetups)" caption="---------------------------------------" />
          } @else if (statsError()) {
            <p class="col-span-full rounded-xl bg-danger-soft px-4 py-3 text-center text-[13px] text-danger-text">
              تعذر تحميل الإحصائيات. <button type="button" class="font-bold underline" (click)="loadStats()">إعادة المحاولة</button>
            </p>
          } @else {
            @for (i of [1, 2, 3]; track i) { <app-skeleton class="h-[172px] w-full rounded-[25px]" /> }
          }
        </div>
      </section>

      <!-- التجمعات -->
      <section class="pt-[60px] md:pt-[42px]" aria-labelledby="org-meetups-title">
        <h2 id="org-meetups-title" class="text-[20px] font-medium leading-[30px] text-primary-700 md:text-[23px] md:leading-[34px]">
          {{ scope() === 'mine' ? 'التجمعات التي تديرينها' : 'تجمعات الزملاء' }}
        </h2>
        <p class="pt-1.5 text-[12px] leading-[18px] text-primary-600/80">
          {{ scope() === 'mine' ? 'تابعي أثر مبادراتك وأديري تفاصيلها بكل سهولة.' : 'تجمعات للعرض والاستفادة من تجارب الزملاء.' }}
        </p>

        <!-- Tabs (org-c-source / org-c-status / org-c-sort) -->
        <div class="mt-6 rounded-2xl border-[0.67px] border-line bg-white px-3 py-[9px] shadow-[0_7px_22px_rgba(37,65,51,0.06)]">
          <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-2.5">
            <div class="flex flex-col gap-3 md:flex-row md:items-center md:gap-5">
              <app-segmented look="source" ariaLabel="مصدر التجمعات" [options]="sourceOptions()" [value]="scope()" (changed)="setScope($event)"
                [block]="true" class="w-full md:w-[285px] md:shrink-0" />
              <span class="h-px w-full bg-line md:h-[39px] md:w-px md:shrink-0" aria-hidden="true"></span>
              <app-segmented look="status" ariaLabel="حالة التجمع" [options]="statusOptions()" [value]="state()" (changed)="setState($event)"
                [block]="true" class="w-full md:w-[330px] md:shrink-0" />
            </div>
            <div class="flex flex-col gap-2 md:flex-row-reverse">
              <app-select-field look="filter" [options]="govOptions()" [ngModel]="governorate()" (ngModelChange)="setGov($event)" searchable
                class="w-full md:flex-1 lg:w-[129px] lg:flex-none" />
              <app-select-field look="filter" [options]="sortOptions" [ngModel]="sort()" (ngModelChange)="setSort($event)"
                class="w-full md:flex-1 lg:w-[155px] lg:flex-none" />
            </div>
          </div>
        </div>

        <!-- cards (carousel of 2 on tablet/desktop, stacked on mobile) -->
        <div class="pt-7">
          @if (loading()) {
            <div class="mx-auto grid max-w-[1132px] grid-cols-1 gap-[22px] md:max-w-[633px] lg:max-w-[1132px] lg:grid-cols-2">
              <app-skeleton variant="meetup-card" /><app-skeleton variant="meetup-card" class="hidden md:block" />
            </div>
          } @else if (error()) {
            <app-ds-empty title="تعذر تحميل التجمعات" [text]="error()!" icon="exclamation-triangle">
              <button type="button" class="text-[13px] font-bold text-primary-700 underline" (click)="reload()">إعادة المحاولة</button>
            </app-ds-empty>
          } @else if (!meetups().length) {
            <app-ds-empty [title]="scope() === 'mine' ? 'لا توجد تجمعات بعد' : 'لا توجد تجمعات للزملاء'"
              [text]="scope() === 'mine' ? 'ابدئي أول تجمع وشاركي المتطوعين في صناعة الأثر.' : 'جربي تغيير الفلاتر لعرض تجمعات أخرى.'">
              @if (scope() === 'mine') {
                <button type="button" class="mt-2 rounded-xl bg-primary-700 px-5 py-2.5 text-[14px] font-bold text-white" (click)="openCreate()">انشاء تجمع جديد</button>
              }
            </app-ds-empty>
          } @else {
            <div class="flex items-center justify-center gap-3 md:-mx-[16px] lg:-mx-[36px]">
              @if (pages() > 1) {
                <button type="button" class="hidden shrink-0 rounded-full md:block disabled:cursor-default" aria-label="التجمع التالي"
                  [disabled]="page() >= pages() - 1" (click)="page.set(page() + 1)">
                  <app-icon [name]="page() < pages() - 1 ? 'carousel-next' : 'carousel-prev'" [size]="48" class="block text-primary-700" [class.-scale-x-100]="page() >= pages() - 1" />
                </button>
              }
              <div class="grid w-full grid-cols-1 gap-[22px] md:max-w-[633px] lg:max-w-[1132px] lg:grid-cols-2">
                @for (m of visible(); track m._id) {
                  <app-gathering-card [meetup]="m" variant="organizer" [mine]="scope() === 'mine'" [compact]="isMobile()" class="h-full"
                    (attendance)="openAttendance($event)" (toggleRegistration)="toggleRegistration($event)" (complete)="complete($event)" (requests)="openRegistrations($event, 'pending')"
                    (menu)="openMenu($event.meetup, $event.event)">
                    @if (scope() === 'mine' && (m.state === 'completed' || m.state === 'cancelled')) {
                      <div class="mt-3 flex gap-2 rounded-[14px] bg-warning-soft px-2.5 py-[9px]">
                        <button type="button" class="flex-1 rounded-lg border-[0.67px] border-primary-700/25 bg-white px-3 py-2.5 text-[10px] text-[#49421D] transition hover:bg-page" (click)="openReviews(m)">تقييمات التجمع</button>
                        <button type="button" class="flex-1 rounded-lg border-[0.67px] border-primary-700/25 bg-white px-3 py-2.5 text-[10px] text-[#49421D] transition hover:bg-page" (click)="openEmail(m)">إرسال إيميل رسمي</button>
                      </div>
                    }
                  </app-gathering-card>
                }
              </div>
              @if (pages() > 1) {
                <button type="button" class="hidden shrink-0 rounded-full md:block disabled:cursor-default" aria-label="التجمع السابق"
                  [disabled]="page() === 0" (click)="page.set(page() - 1)">
                  <app-icon [name]="page() > 0 ? 'carousel-next' : 'carousel-prev'" [size]="48" class="block text-primary-700" [class.-scale-x-100]="page() > 0" />
                </button>
              }
            </div>
          }
        </div>
      </section>

      <div class="pt-[70px]">
        <app-org-feedback-section />
      </div>
    </div>

    <!-- org-c-box: meetup actions menu -->
    @if (menu(); as mm) {
      <div role="menu" aria-label="خيارات التجمع" class="fixed z-[900] w-[210px] rounded-10 border-[0.67px] border-line bg-page p-[7px] shadow-[0_14px_40px_rgba(63,91,74,0.10)] animate-fade-in"
        [style.top.px]="mm.top" [style.left.px]="mm.left" (click)="$event.stopPropagation()">
        <button type="button" role="menuitem" class="flex w-full items-center gap-2 rounded-lg p-3 text-[11px] leading-4 text-[#49421D] hover:bg-primary-50" (click)="menuAction('email')">
          <app-icon name="envelope" [size]="20" /> إرسال إيميل رسمي
        </button>
        <button type="button" role="menuitem" class="flex w-full items-center gap-2 rounded-lg p-3 text-[11px] leading-4 text-[#49421D] hover:bg-primary-50" (click)="menuAction('edit')">
          <app-icon name="pencil" [size]="20" /> تعديل التجمع
        </button>
        <button type="button" role="menuitem" class="flex w-full items-center gap-2 rounded-lg p-3 text-[11px] leading-4 text-[#49421D] hover:bg-primary-50" (click)="menuAction('requests')">
          <app-icon name="users" [size]="20" /> المتطوعون وطلبات الانضمام
          @if (mm.meetup.pending_count) { <span class="ms-auto rounded-full bg-warning px-1.5 text-[10px] leading-4 text-white">{{ mm.meetup.pending_count }}</span> }
        </button>
        <button type="button" role="menuitem" class="flex w-full items-center gap-2 rounded-lg p-3 text-[11px] leading-4 text-[#49421D] hover:bg-primary-50" (click)="menuAction('reviews')">
          <app-icon name="calendar" [size]="20" /> تقييمات التجمع
        </button>
        <button type="button" role="menuitem" class="flex w-full items-center gap-2 rounded-lg p-3 text-[11px] leading-4 text-danger hover:bg-danger-soft" (click)="menuAction('cancel')">
          <app-icon name="x-mark" [size]="20" /> إلغاء التجمع
        </button>
      </div>
    }

    <app-meetup-wizard-dialog [(open)]="wizardOpen" [meetup]="wizardMeetup()" (saved)="onSaved()" />
    <app-attendance-sheet-dialog [(open)]="attendanceOpen" [meetup]="activeMeetup()" (saved)="onSaved()" />
    <app-registrations-dialog [(open)]="registrationsOpen" [meetup]="activeMeetup()" [initialTab]="registrationsTab()" (changed)="reload()" />
    <app-reviews-log-dialog [(open)]="reviewsOpen" [meetup]="activeMeetup()" />
    <app-org-email-dialog [(open)]="emailOpen" mode="official" [meetupId]="activeMeetup()?._id ?? null" />
    <app-guide-editor-dialog [(open)]="guideOpen" />
    <app-whatsapp-link-dialog [(open)]="whatsappOpen" />
    <app-org-confirm-dialog [(open)]="dlg.open" [variant]="dlg.config().variant" [title]="dlg.config().title" [message]="dlg.config().message"
      [description]="dlg.config().description ?? ''" [confirmText]="dlg.config().confirmText" [cancelText]="dlg.config().cancelText ?? 'تراجع'"
      [busy]="dlg.busy()" (confirmed)="dlg.confirm()" />
  `,
})
export default class OrganizerWorkspaceComponent implements OnInit {
  private session = inject(SessionService);
  private auth = inject(AuthService);
  private meetupsApi = inject(MeetupsService);
  private metadata = inject(MetadataService);
  private organizer = inject(OrganizerService);
  private notify = inject(NotifyService);
  private destroyRef = inject(DestroyRef);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  user = this.session.user;
  stats = signal<OrganizerStats | null>(null);
  statsError = signal(false);

  // filters
  scope = signal<Scope>('mine');
  state = signal<StateFilter>('all');
  sort = signal<Sort>('newest');
  governorate = signal('');
  readonly sortOptions: SelectOption<Sort>[] = [
    { value: 'newest', label: 'الأحدث تاريخاً' },
    { value: 'oldest', label: 'الأقدم تاريخاً' },
    { value: 'date_asc', label: 'الأقرب موعداً' },
  ];
  govOptions = signal<SelectOption<string>[]>([{ value: '', label: 'كل المحافظات' }]);
  private counts = signal<Counts>({ mine: null, others: null, all: null, active: null, completed: null });
  // RTL: the first option sits on the right
  sourceOptions = computed<SegmentOption<Scope>[]>(() => [
    { value: 'mine', label: 'تجمعاتي', count: this.counts().mine ?? undefined },
    { value: 'others', label: 'تجمعات الزملاء', count: this.counts().others ?? undefined },
  ]);
  statusOptions = computed<SegmentOption<StateFilter>[]>(() => [
    { value: 'all', label: 'الكل', count: this.counts().all ?? undefined },
    { value: 'active', label: 'نشط وقائم', count: this.counts().active ?? undefined },
    { value: 'completed', label: 'تم بنجاح', count: this.counts().completed ?? undefined },
  ]);

  // list + carousel
  meetups = signal<Meetup[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  page = signal(0);
  private viewport = signal(typeof window === 'undefined' ? 1440 : window.innerWidth);
  isMobile = computed(() => this.viewport() < 768);
  pages = computed(() => Math.max(1, Math.ceil(this.meetups().length / PER_PAGE)));
  /** md+: one carousel page (2 cards); mobile: every card stacked */
  visible = computed(() => (this.isMobile() ? this.meetups() : this.meetups().slice(this.page() * PER_PAGE, (this.page() + 1) * PER_PAGE)));
  private reload$ = new Subject<void>();

  // dialogs + menu
  wizardOpen = signal(false);
  wizardMeetup = signal<Meetup | null>(null);
  attendanceOpen = signal(false);
  registrationsOpen = signal(false);
  registrationsTab = signal<'pending' | 'approved'>('pending');
  reviewsOpen = signal(false);
  emailOpen = signal(false);
  guideOpen = signal(false);
  whatsappOpen = signal(false);
  activeMeetup = signal<Meetup | null>(null);
  menu = signal<{ meetup: Meetup; top: number; left: number } | null>(null);
  busy = signal<string | null>(null);
  /** org-d4 / d8 style confirm (ConfirmService does not match these frames) */
  readonly dlg = new OrgConfirmState();

  protected fmt = (n: number | null | undefined) => formatCount(n ?? 0);

  ngOnInit(): void {
    if (!this.user()) this.auth.loadProfile().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ error: () => undefined });
    this.loadStats();
    this.metadata
      .governorates()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: g => this.govOptions.set([{ value: '', label: 'كل المحافظات' }, ...g.map(x => ({ value: x.ar, label: x.ar }))]),
        error: () => undefined,
      });

    this.reload$
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.error.set(null);
          const gov = this.governorate() ? { governorate: this.governorate() } : {};
          const base: MeetupQuery = { scope: this.scope(), sort: this.sort(), ...gov };
          const state = STATE_PARAM[this.state()];
          const total = (q: MeetupQuery) =>
            this.meetupsApi.list({ ...q, limit: 1 }).pipe(
              map(r => r.pagination?.total ?? r.items.length),
              catchError(() => of(null)),
            );
          return forkJoin({
            list: this.meetupsApi.list({ ...base, ...(state ? { state } : {}), limit: 50 }),
            mine: total({ scope: 'mine', ...gov }),
            others: total({ scope: 'others', ...gov }),
            active: total({ ...base, state: STATE_PARAM.active }),
            completed: total({ ...base, state: STATE_PARAM.completed }),
          }).pipe(catchError((e: AppError) => of({ error: e?.message || 'حدث خطأ غير متوقع' })));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(r => {
        this.loading.set(false);
        if ('error' in r) {
          this.error.set(r.error);
          return;
        }
        this.meetups.set(r.list.items);
        this.page.set(Math.min(this.page(), Math.max(0, Math.ceil(r.list.items.length / PER_PAGE) - 1)));
        const all = this.scope() === 'mine' ? r.mine : r.others;
        this.counts.set({ mine: r.mine, others: r.others, all, active: r.active, completed: r.completed });
      });
    this.reload();
    // also reacts when a notification link is opened while the workspace is already showing
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(q => this.openFromLink(q));
  }

  /**
   * Deep links (meetup page buttons, notifications, old /organizer/meetups/:id/... URLs):
   *   ?edit=<id>  edit wizard · ?volunteers=<id>  registered volunteers · ?requests=<id>  join requests · ?attendance=<id>
   * Works for admins on any meetup and for owners on their own (the API enforces it).
   */
  private openFromLink(q: ParamMap): void {
    const action = (['edit', 'volunteers', 'requests', 'attendance'] as const).find(k => q.get(k));
    if (!action) return;
    const id = q.get(action)!;
    this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
    this.meetupsApi.get(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: m => {
        if (action === 'edit') {
          this.wizardMeetup.set(m);
          this.wizardOpen.set(true);
        } else if (action === 'attendance') {
          this.openAttendance(m);
        } else {
          this.openRegistrations(m, action === 'requests' || m.pending_count ? 'pending' : 'approved');
        }
      },
      error: (e: AppError) => this.notify.error(e, 'تعذر فتح التجمع'),
    });
  }

  openRegistrations(m: Meetup, tab: 'pending' | 'approved' = 'pending'): void {
    this.activeMeetup.set(m);
    this.registrationsTab.set(tab);
    this.registrationsOpen.set(true);
  }

  loadStats(): void {
    this.statsError.set(false);
    this.organizer
      .stats()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: s => this.stats.set(s), error: () => this.statsError.set(true) });
  }

  reload(): void {
    this.reload$.next();
  }

  onResize(): void {
    this.viewport.set(window.innerWidth);
    this.closeMenu();
  }

  setScope(s: Scope): void {
    this.scope.set(s);
    this.page.set(0);
    this.reload();
  }
  setState(s: StateFilter): void {
    this.state.set(s);
    this.page.set(0);
    this.reload();
  }
  setSort(s: Sort): void {
    this.sort.set(s);
    this.page.set(0);
    this.reload();
  }
  setGov(g: string | null): void {
    this.governorate.set(g ?? '');
    this.page.set(0);
    this.reload();
  }

  // ── card actions ──
  openCreate(): void {
    this.wizardMeetup.set(null);
    this.wizardOpen.set(true);
  }

  openAttendance(m: Meetup): void {
    this.activeMeetup.set(m);
    this.attendanceOpen.set(true);
  }

  openReviews(m: Meetup): void {
    this.activeMeetup.set(m);
    this.reviewsOpen.set(true);
  }

  openEmail(m: Meetup): void {
    this.activeMeetup.set(m);
    this.emailOpen.set(true);
  }

  toggleRegistration(m: Meetup): void {
    if (this.busy()) return;
    const open = m.registration_open === false;
    this.busy.set(m._id);
    this.meetupsApi.setRegistrationOpen(m._id, open).subscribe({
      next: updated => {
        this.busy.set(null);
        this.meetups.update(list => list.map(x => (x._id === m._id ? { ...x, ...updated, registration_open: open } : x)));
        this.notify.success(open ? 'تم فتح التسجيل' : 'تم إغلاق التسجيل');
      },
      error: (e: AppError) => {
        this.busy.set(null);
        this.notify.error(e, 'تعذر تحديث التسجيل');
      },
    });
  }

  complete(m: Meetup): void {
    this.dlg.ask(
      {
        variant: 'publish',
        title: 'إنهاء التجمع',
        message: 'هل تريدين إنهاء التجمع الآن؟',
        description: m.attendance_taken
          ? 'سيتم احتساب 10 نقاط لكل متطوع حاضر، وإضافة علامات الثقة التي منحتها في كشف الحضور.'
          : 'لم يتم تسجيل الحضور بعد، ولن تُحتسب النقاط وعلامات الثقة إلا للمتطوعين المسجلين كحاضرين.',
        confirmText: 'إنهاء التجمع',
      },
      () =>
        this.meetupsApi.complete(m._id).pipe(
          tap({
            next: r => this.notify.success(r.points_awarded ? `تم إنهاء التجمع ومنح النقاط لـ ${r.points_awarded} متطوع` : 'تم إنهاء التجمع'),
            error: (e: AppError) => this.notify.error(e, 'تعذر إنهاء التجمع'),
          }),
        ),
      ok => ok && this.onSaved(),
    );
  }

  openMenu(m: Meetup, e: MouseEvent): void {
    e.stopPropagation();
    const btn = (e.currentTarget as HTMLElement | null) ?? (e.target as HTMLElement);
    const r = btn.getBoundingClientRect();
    const width = 210;
    const height = 245;
    const left = Math.min(Math.max(8, r.left), window.innerWidth - width - 8);
    const below = r.bottom + 6;
    const top = below + height > window.innerHeight ? Math.max(8, r.top - height - 6) : below;
    this.menu.set({ meetup: m, top, left });
  }

  closeMenu(): void {
    if (this.menu()) this.menu.set(null);
  }

  menuAction(action: 'email' | 'edit' | 'reviews' | 'requests' | 'cancel'): void {
    const m = this.menu()?.meetup;
    this.menu.set(null);
    if (!m) return;
    if (action === 'email') return this.openEmail(m);
    if (action === 'requests') return this.openRegistrations(m, m.pending_count ? 'pending' : 'approved');
    if (action === 'reviews') return this.openReviews(m);
    if (action === 'edit') {
      this.wizardMeetup.set(m);
      this.wizardOpen.set(true);
      return;
    }
    this.dlg.ask(
      {
        variant: 'danger',
        title: 'إلغاء التجمع',
        message: 'هل أنت متأكدة من إلغاء التجمع؟',
        description: 'سيتم تحديث حالة التجمع ولن يتمكن المتطوعون من التسجيل.',
        confirmText: 'متابعة الإلغاء',
      },
      () =>
        this.meetupsApi.cancel(m._id).pipe(
          tap({ next: () => this.notify.success('تم إلغاء التجمع'), error: (e: AppError) => this.notify.error(e, 'تعذر إلغاء التجمع') }),
        ),
      ok => ok && this.onSaved(),
    );
  }

  onSaved(): void {
    this.reload();
    this.loadStats();
  }
}
