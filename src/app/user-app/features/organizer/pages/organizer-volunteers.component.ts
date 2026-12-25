import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, OnInit, computed, inject, signal, viewChild, viewChildren } from '@angular/core';
import { Observable, Subject, debounceTime, distinctUntilChanged, expand, map, of, reduce, switchMap, tap, catchError, EMPTY } from 'rxjs';
import { Governorate, OrganizerVolunteer, OrganizerVolunteerQuery, Paged } from '../../../../libs/models/api.models';
import { OrganizerService } from '../../../../libs/services/api/community.services';
import { MetadataService } from '../../../../libs/services/api/content.services';
import {
  ButtonComponent, DsEmptyStateComponent, DsPaginationComponent, NotifyService, SkeletonComponent, exportCsv, gregorianDate,
} from '../../../../libs/ui/design';
import { OrgConfirmDialogComponent } from '../dialogs/org-confirm-dialog.component';
import { OrgConfirmState } from '../workspace/confirm-state';
import { OrgEmailDialogComponent, EmailRecipient } from '../volunteers/org-email-dialog.component';
import { OrgVolunteerCardComponent } from '../volunteers/volunteer-card.component';
import { OrgPointsDialogComponent } from '../volunteers/points-dialog.component';

const PAGE_SIZE = 12;
const A = 'assets/design/organizer/';
type SortKey = '' | 'points' | 'participation';

/** /organizer/volunteers — org-vols (desktop), org-t5/t6 (tablet), org-m5..m7 (mobile). */
@Component({
  selector: 'app-organizer-volunteers',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DsEmptyStateComponent, DsPaginationComponent, SkeletonComponent, OrgEmailDialogComponent, OrgVolunteerCardComponent, OrgPointsDialogComponent, OrgConfirmDialogComponent],
  template: `
    <div class="mx-auto w-full max-w-[1180px] px-4 pb-[60px] pt-7 lg:px-0 lg:pb-20 lg:pt-[58px]">
      <!-- heading -->
      <section class="flex flex-col items-center gap-4 md:flex-row md:items-end md:justify-between md:px-5 lg:items-center lg:px-0">
        <div class="text-center md:text-start">
          <h1 class="pt-[5px] text-[24px] font-medium md:text-[29px] leading-[44px] text-ink-soft">إدارة المتطوعين</h1>
          <p class="pt-1 text-[11px] leading-4 text-ink">نظّمي الفريق وتابعي التزام ونقاط المتطوعين من مكان واحد.</p>
        </div>
        <button type="button" class="ds-btn-secondary flex h-11 w-full whitespace-nowrap items-center justify-center gap-2 rounded-10 px-4 text-[16px] leading-[14px] text-success transition disabled:opacity-60 md:w-[200px]"
          [disabled]="exporting()" [attr.aria-busy]="exporting()" (click)="exportList()">
          @if (exporting()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-success/30 border-t-success"></span> }
          @else { <img [src]="A + 'vols-download.svg'" alt="" width="20" height="20" /> }
          <span class="ds-btn-label">حمل كشف المتطوعين</span>
        </button>
      </section>

      <!-- workspace -->
      <section class="mt-6 flex flex-col overflow-hidden rounded-[13px] border-[0.67px] border-line bg-page shadow-[0_14px_40px_rgba(63,91,74,0.10)] md:rounded-2xl lg:mt-[41px] lg:min-h-[965px]"
        aria-label="قائمة المتطوعين">
        <!-- toolbar -->
        <div class="grid grid-cols-2 gap-[9px] bg-[#F3F6EF] px-[14px] py-5 md:px-6 lg:flex lg:items-center">
          <label class="col-span-2 flex h-[43px] items-center gap-[9px] rounded-[9px] border-[0.67px] border-line bg-white px-[13px] focus-within:border-primary-400 lg:w-[429px] lg:flex-none">
            <img [src]="A + 'vols-search.svg'" alt="" width="20" height="20" />
            <span class="sr-only">بحث</span>
            <input type="search" class="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-[11px] text-ink outline-none placeholder:text-[10px] placeholder:text-[#49421D]/50 focus:ring-0"
              placeholder="ابحثي باسم المتطوع أو رقم التليفون" [value]="q()" (input)="onSearch($any($event.target).value)" />
          </label>
          <div class="relative lg:w-[220px]">
            <select class="vols-select" aria-label="تصفية حسب المحافظة" (change)="setGovernorate($any($event.target).value)">
              <option value="" [selected]="!governorate()">كل المحافظات</option>
              @for (g of governorates(); track g.ar) { <option [value]="g.ar" [selected]="g.ar === governorate()">{{ g.ar }}</option> }
            </select>
            <img [src]="A + 'vols-chevron.svg'" alt="" class="pointer-events-none absolute end-4 top-1/2 h-[42px] w-5 -translate-y-1/2" />
          </div>
          <div class="relative lg:w-[220px]">
            <select class="vols-select" aria-label="ترتيب المتطوعين" [value]="sort()" (change)="setSort($any($event.target).value)">
              <option value="">الأعلى نقاطاً / الأكثر مشاركة</option>
              <option value="points">الأعلى نقاطاً</option>
              <option value="participation">الأكثر مشاركة</option>
            </select>
            <img [src]="A + 'vols-chevron.svg'" alt="" class="pointer-events-none absolute end-4 top-1/2 h-[42px] w-5 -translate-y-1/2" />
          </div>
          <button type="button" class="flex h-9 items-center justify-center gap-2 rounded-lg border-[0.67px] border-primary-600 px-[13px] text-[9px] leading-[14px] text-success transition hover:bg-primary-50 lg:ms-[5px]"
            [attr.aria-expanded]="roleEditor()" (click)="openRoleEditor(null)">
            <img [src]="A + 'vols-plus.svg'" alt="" width="17" height="17" /> إضافة دور جديد
          </button>
          <button type="button" class="col-span-2 flex h-[43px] items-center justify-center gap-2 rounded-lg bg-primary-600 px-[14px] text-[9px] leading-[14px] text-white shadow-[0_8px_20px_rgba(74,130,102,0.2)] transition hover:bg-primary-700 lg:ms-[2px] lg:bg-ink lg:hover:bg-ink-deep"
            [disabled]="emailLoading()" (click)="openEmail([])">
            @if (emailLoading()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> }
            @else { <img [src]="A + 'vols-mail-white.svg'" alt="" width="20" height="20" /> }
            إرسال إيميل
          </button>
        </div>

        <!-- org-c-container2: add new role -->
        @if (roleEditor()) {
          <form class="flex flex-wrap items-center justify-end gap-[7px] bg-[#FBFAF3] px-[14px] py-3 animate-fade-in md:px-6" (submit)="$event.preventDefault(); saveRole()">
            <label class="sr-only" for="vols-new-role">اسم الدور الجديد</label>
            <input #roleInput id="vols-new-role" type="text" maxlength="60" placeholder="اكتبي اسم الدور الجديد" autocomplete="off"
              class="h-[33px] w-full rounded-lg border-[0.67px] border-line bg-white px-2.5 text-[11px] text-ink outline-none placeholder:text-[9px] placeholder:text-[#49421D]/50 focus:border-primary-400 focus:ring-0 sm:w-[210px]"
              [value]="newRoleName()" (input)="newRoleName.set($any($event.target).value)" (keydown.escape)="closeRoleEditor()" />
            <button type="submit" [disabled]="savingRole() || !newRoleName().trim()"
              class="flex h-[33px] items-center gap-2 rounded-lg bg-primary-600 px-[11px] text-[9px] leading-[14px] text-white shadow-[0_8px_20px_rgba(74,130,102,0.2)] transition hover:bg-primary-700 disabled:opacity-60">
              <img [src]="A + 'vols-check-white.svg'" alt="" width="16" height="16" /> حفظ الدور
            </button>
            <button type="button" class="h-[33px] rounded-lg px-[11px] text-[9px] leading-[14px] text-[#49421D] hover:bg-page" (click)="closeRoleEditor()">إلغاء</button>
            @if (roleTarget(); as t) { <p class="w-full text-end text-[8px] text-muted">سيُعيَّن الدور الجديد لـ {{ t.name }}</p> }
          </form>
        }

        <!-- mobile: available roles + list heading (org-m5) -->
        <div class="flex flex-col gap-5 bg-[#FBFAF3] px-[14px] py-3 md:hidden">
          <div class="flex flex-col gap-1">
            <p class="text-[10px] font-bold leading-[15px] text-[#6D632C]">الأدوار المتاحة</p>
            <p class="text-[8px] leading-3 text-muted">{{ roles().join(' • ') || '—' }}</p>
          </div>
          <p class="text-[8px] leading-3 text-muted">يمكنك إضافة أدوار جديدة من شريط الأدوات أعلاه</p>
        </div>
        <div class="flex flex-col gap-[3px] px-[14px] pb-2.5 pt-3.5 md:hidden">
          <h2 class="text-[13px] font-medium leading-5 text-[#6D632C]">كروت المتطوعين</h2>
          @if (!loading() && !error()) { <p class="text-[9px] leading-[14px] text-muted">{{ volunteers().length }} متطوعين ظاهرين من أصل {{ total() }}</p> }
        </div>

        <!-- cards -->
        <div class="flex-1 px-2.5 pb-[18px] pt-[7px] md:px-[18px] md:pb-6 md:pt-2 lg:pe-[10px] lg:ps-[18px]">
          @if (loading()) {
            <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-[26px]" aria-busy="true" aria-label="جاري التحميل">
              @for (i of [1, 2, 3, 4, 5, 6]; track i) { <app-skeleton class="h-[331px] rounded-[14px]" /> }
            </div>
          } @else if (error()) {
            <app-ds-empty title="تعذر تحميل المتطوعين" [text]="error()" icon="exclamation-triangle">
              <button appBtn size="sm" (click)="load()">إعادة المحاولة</button>
            </app-ds-empty>
          } @else if (!volunteers().length) {
            <app-ds-empty [title]="filtered() ? 'لا توجد نتائج مطابقة' : 'لا يوجد متطوعون بعد'"
              [text]="filtered() ? 'جربي كلمة بحث أو محافظة أخرى.' : 'سيظهر هنا المتطوعون المسجلون في تجمعاتك.'">
              @if (filtered()) { <button appBtn="outline" size="sm" (click)="clearFilters()">مسح التصفية</button> }
            </app-ds-empty>
          } @else {
            <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-[26px]">
              @for (v of volunteers(); track v._id) {
                <app-org-volunteer-card [volunteer]="v" [roles]="roles()" [busyStatus]="statusBusy() === v._id"
                  (addPoints)="addPoints($event)" (toggleStatus)="toggleStatus($event)" (email)="openEmail([$event._id])" (newRole)="openRoleEditor($event)" />
              }
            </div>
            @if (totalPages() > 1) {
              <app-ds-pagination class="mt-6 block" [page]="page()" [totalPages]="totalPages()" (pageChange)="goTo($event)" />
            }
          }
        </div>

        <p class="px-[30px] pb-5 pt-2.5 text-center text-[9px] leading-[14px] text-muted">يتم حفظ المهام والحالات والملاحظات تلقائياً • النقاط محسوبة بواقع 10 نقاط لكل تجمع</p>
      </section>
    </div>

    <app-org-email-dialog [(open)]="emailOpen" mode="select" [recipients]="emailRecipients()" [selectedIds]="emailSelected()" />
    <app-org-points-dialog [(open)]="pointsOpen" [volunteer]="pointsFor()" (saved)="onPoints($event)" />
    <app-org-confirm-dialog [(open)]="dlg.open" [variant]="dlg.config().variant" [title]="dlg.config().title" [message]="dlg.config().message"
      [description]="dlg.config().description ?? ''" [confirmText]="dlg.config().confirmText" [cancelText]="dlg.config().cancelText ?? 'تراجع'"
      [busy]="dlg.busy()" (confirmed)="dlg.confirm()" />
  `,
  styles: `
    .vols-select { appearance: none; background-image: none; width: 100%; height: 43px; border-radius: 8px; border: 0.67px solid #DCE8DF; background-color: #fff;
      padding: 0 16px 0 44px; font-size: 11px; color: #49421D; outline: none; cursor: pointer; }
    :host-context([dir='rtl']) .vols-select { padding: 0 16px 0 44px; }
    .vols-select:focus { border-color: #7DB599; box-shadow: none; }
    @media (min-width: 1024px) { .vols-select { height: 45px; } }
  `,
})
export default class OrganizerVolunteersComponent implements OnInit {
  private organizer = inject(OrganizerService);
  private metadata = inject(MetadataService);
  /** org-d6 confirm (ConfirmService does not match the frame) */
  readonly dlg = new OrgConfirmState();
  private notify = inject(NotifyService);
  private destroyRef = inject(DestroyRef);

  protected readonly A = A;
  private cards = viewChildren(OrgVolunteerCardComponent);
  private roleInput = viewChild<ElementRef<HTMLInputElement>>('roleInput');

  // filters
  q = signal('');
  governorate = signal('');
  sort = signal<SortKey>('');
  page = signal(1);
  private search$ = new Subject<string>();
  private reload$ = new Subject<void>();

  // data
  volunteers = signal<OrganizerVolunteer[]>([]);
  total = signal(0);
  totalPages = signal(1);
  loading = signal(true);
  error = signal('');
  governorates = signal<Governorate[]>([]);
  roles = signal<string[]>([]);
  filtered = computed(() => !!(this.q().trim() || this.governorate()));

  // actions
  statusBusy = signal<string | null>(null);
  exporting = signal(false);
  roleEditor = signal(false);
  roleTarget = signal<OrganizerVolunteer | null>(null);
  newRoleName = signal('');
  savingRole = signal(false);
  pointsOpen = signal(false);
  pointsFor = signal<OrganizerVolunteer | null>(null);
  emailOpen = signal(false);
  emailLoading = signal(false);
  emailRecipients = signal<EmailRecipient[]>([]);
  emailSelected = signal<string[]>([]);

  ngOnInit(): void {
    const s1 = this.search$.pipe(debounceTime(350), map(v => v.trim()), distinctUntilChanged()).subscribe(() => {
      this.page.set(1);
      this.load();
    });
    const s2 = this.reload$
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set('');
        }),
        switchMap(() =>
          this.organizer.volunteers(this.query({ page: this.page(), limit: PAGE_SIZE })).pipe(
            catchError(e => {
              this.error.set(e?.message || 'حدث خطأ غير متوقع');
              this.loading.set(false);
              return EMPTY;
            }),
          ),
        ),
      )
      .subscribe(res => {
        this.volunteers.set(res.items);
        this.total.set(res.pagination?.total ?? res.items.length);
        this.totalPages.set(Math.max(1, res.pagination?.total_pages ?? 1));
        this.loading.set(false);
      });
    this.destroyRef.onDestroy(() => {
      s1.unsubscribe();
      s2.unsubscribe();
    });

    this.metadata.governorates().subscribe({ next: g => this.governorates.set(g), error: () => {} });
    this.organizer.taskRoles().subscribe({ next: r => this.roles.set(r ?? []), error: () => {} });
    this.load();
  }

  private query(extra: OrganizerVolunteerQuery = {}): OrganizerVolunteerQuery {
    const q: OrganizerVolunteerQuery = { ...extra };
    if (this.q().trim()) q.q = this.q().trim();
    if (this.governorate()) q.governorate = this.governorate();
    if (this.sort()) q.sort = this.sort() as 'points' | 'participation';
    return q;
  }

  load(): void {
    this.reload$.next();
  }

  onSearch(value: string): void {
    this.q.set(value);
    this.search$.next(value);
  }
  setGovernorate(v: string): void {
    this.governorate.set(v);
    this.page.set(1);
    this.load();
  }
  setSort(v: SortKey): void {
    this.sort.set(v);
    this.page.set(1);
    this.load();
  }
  clearFilters(): void {
    this.q.set('');
    this.governorate.set('');
    this.page.set(1);
    this.load();
  }
  goTo(p: number): void {
    this.page.set(p);
    this.load();
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** Every volunteer matching the current filters (all pages). */
  private fetchAll(): Observable<OrganizerVolunteer[]> {
    const size = 200;
    const fetch = (page: number) => this.organizer.volunteers(this.query({ page, limit: size }));
    return fetch(1).pipe(
      expand((res: Paged<OrganizerVolunteer>) => {
        const p = res.pagination;
        return p && p.has_next_page ? fetch(p.page + 1) : EMPTY;
      }),
      reduce((all, res) => all.concat(res.items), [] as OrganizerVolunteer[]),
    );
  }

  exportList(): void {
    this.exporting.set(true);
    this.fetchAll().subscribe({
      next: rows => {
        this.exporting.set(false);
        if (!rows.length) return this.notify.info('لا يوجد متطوعون لتصديرهم');
        exportCsv('كشف-المتطوعين', rows, [
          { header: 'الاسم', value: r => r.name },
          { header: 'رقم الهاتف', value: r => r.phone_number ?? '' },
          { header: 'البريد الإلكتروني', value: r => r.email ?? '' },
          { header: 'المحافظة', value: r => r.governorate ?? '' },
          { header: 'نقاط الأثر', value: r => r.impact_points },
          { header: 'المهام المكتملة', value: r => r.completed_tasks },
          { header: 'آخر مهمة', value: r => r.last_task ?? '' },
          { header: 'آخر حضور', value: r => (r.last_attendance ? gregorianDate(r.last_attendance) : '') },
          { header: 'حالة الحساب', value: r => (r.account_status === 'active' ? 'نشط' : r.account_status === 'suspended' ? 'معطّل' : 'محظور') },
          { header: 'ملاحظات', value: r => r.organizer_note ?? '' },
        ]);
      },
      error: e => {
        this.exporting.set(false);
        this.notify.error(e, 'تعذر تحميل كشف المتطوعين');
      },
    });
  }

  // ── email (org-d2) ──
  openEmail(preselect: string[]): void {
    this.emailSelected.set(preselect);
    if (preselect.length && this.total() <= this.volunteers().length) {
      this.emailRecipients.set(this.volunteers());
      this.emailOpen.set(true);
      return;
    }
    this.emailLoading.set(true);
    this.fetchAll().subscribe({
      next: rows => {
        this.emailLoading.set(false);
        if (!rows.length) return this.notify.info('لا يوجد متطوعون لمراسلتهم');
        this.emailRecipients.set(rows);
        this.emailOpen.set(true);
      },
      error: e => {
        this.emailLoading.set(false);
        this.notify.error(e, 'تعذر تحميل المتطوعين');
      },
    });
  }

  // ── points ──
  addPoints(v: OrganizerVolunteer): void {
    this.pointsFor.set(v);
    this.pointsOpen.set(true);
  }
  onPoints(e: { id: string; impact_points: number }): void {
    this.patch(e.id, { impact_points: e.impact_points });
  }

  // ── status (org-d6) ──
  toggleStatus(v: OrganizerVolunteer): void {
    const activate = v.account_status !== 'active';
    if (v.account_status === 'blacklisted') return this.notify.info('هذا الحساب محظور من الإدارة ولا يمكن تغييره من هنا');
    const next = activate ? 'active' : 'suspended';
    this.dlg.ask(
      activate
        ? {
            variant: 'publish',
            title: 'إعادة تفعيل حساب المتطوع',
            message: `هل تريدين إعادة تفعيل حساب ${v.name}؟`,
            description: 'سيتمكن المتطوع من تسجيل الدخول والمشاركة من جديد.',
            confirmText: 'تفعيل الحساب',
          }
        : {
            variant: 'user-x',
            title: 'تأكيد تعطيل حساب المتطوع',
            message: `هل تريدين تعطيل حساب ${v.name}؟`,
            description: 'لن يتمكن المتطوع من استخدام حسابه حتى إعادة تفعيله، ولن تتأثر سجلاته السابقة.',
            confirmText: 'تعطيل الحساب',
          },
      () => {
        this.statusBusy.set(v._id);
        return this.organizer.setVolunteerStatus(v._id, next).pipe(
          tap({
            next: () => {
              this.statusBusy.set(null);
              this.patch(v._id, { account_status: next });
              this.notify.success(activate ? `تم تفعيل حساب ${v.name}` : `تم تعطيل حساب ${v.name}`);
            },
            error: e => {
              this.statusBusy.set(null);
              this.notify.error(e, 'تعذر تغيير حالة الحساب');
            },
          }),
        );
      },
    );
  }

  // ── roles (org-c-container2) ──
  openRoleEditor(target: OrganizerVolunteer | null): void {
    this.roleTarget.set(target);
    this.newRoleName.set('');
    this.roleEditor.set(true);
    setTimeout(() => this.roleInput()?.nativeElement.focus());
  }
  closeRoleEditor(): void {
    this.roleEditor.set(false);
    this.roleTarget.set(null);
  }
  saveRole(): void {
    const name = this.newRoleName().trim();
    if (!name) return;
    const target = this.roleTarget();
    const exists = this.roles().includes(name);
    const save$ = exists ? of(this.roles()) : this.organizer.saveTaskRoles([...this.roles(), name]);
    this.savingRole.set(true);
    save$.subscribe({
      next: roles => {
        this.savingRole.set(false);
        this.roles.set(Array.isArray(roles) && roles.length ? roles : [...this.roles(), name]);
        this.closeRoleEditor();
        if (target) this.cards().find(c => c.volunteer()._id === target._id)?.setTask(name);
        else if (!exists) this.notify.success(`تمت إضافة دور "${name}"`);
      },
      error: e => {
        this.savingRole.set(false);
        this.notify.error(e, 'تعذر حفظ الدور');
      },
    });
  }

  private patch(id: string, changes: Partial<OrganizerVolunteer>): void {
    this.volunteers.update(list => list.map(x => (x._id === id ? { ...x, ...changes } : x)));
  }
}
