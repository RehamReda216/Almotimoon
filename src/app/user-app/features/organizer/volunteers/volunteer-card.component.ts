import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { Subject, debounceTime } from 'rxjs';
import { OrganizerVolunteer } from '../../../../libs/models/api.models';
import { OrganizerService } from '../../../../libs/services/api/community.services';
import { initialsOf, NotifyService } from '../../../../libs/ui/design';
import { gregorianDate } from '../../../../libs/utils/arabic-dates';
import { mediaUrl } from '../../../../libs/utils/format';

export const NEW_ROLE = '__new_role__';
const A = 'assets/design/organizer/';

/** Days without a completed attendance before a volunteer counts as "غير نشط". */
const INACTIVE_AFTER_DAYS = 60;

/**
 * Volunteer card (org-vols "Article", org-art1/2/3): avatar, name, governorate • status dot, points / tasks pills,
 * task dropdown (+ "إضافة دور جديد"), اتصال مباشر, and icon buttons: mail, notes (art3), participation (art2), disable.
 * Task and notes auto-save here; the page handles status, email, points and new roles.
 */
@Component({
  selector: 'app-org-volunteer-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @let v = volunteer();
    <article class="flex h-full flex-col rounded-[14px] border-[0.67px] border-success/[.18] bg-page p-[15px] shadow-[0_6px_20px_rgba(62,89,73,0.05)]"
      [attr.aria-label]="v.name">
      <!-- head -->
      <div class="flex flex-col items-center px-2 pb-3 pt-1 text-center">
        @if (avatar()) {
          <img [src]="avatar()" [alt]="'صورة ' + v.name" loading="lazy"
            class="h-16 w-16 rounded-full border-4 border-[#EDF4EF] object-cover shadow-[0_5px_16px_rgba(54,91,70,0.14)]" />
        } @else {
          <span class="grid h-16 w-16 place-items-center rounded-full border-4 border-[#EDF4EF] bg-primary-100 text-[18px] font-bold text-success shadow-[0_5px_16px_rgba(54,91,70,0.14)]"
            aria-hidden="true">{{ initials() }}</span>
        }
        <h3 class="pb-[5px] pt-[7px] text-[14px] font-bold leading-[21px] text-success">{{ v.name }}</h3>
        <p class="flex items-center gap-1.5 text-[8px] leading-3 text-muted">
          <span class="h-[7px] w-[7px] shrink-0 rounded-full" [style.background]="status().color" [style.box-shadow]="'0 0 0 3px ' + status().color + '1C'"></span>
          <span>{{ statusLine() }}</span>
        </p>
      </div>

      <div class="h-[0.67px] bg-line"></div>

      <!-- pills -->
      <div class="flex justify-center gap-[7px] py-[11px]">
        <button type="button" class="group flex h-[34px] items-center gap-[5px] rounded-full bg-[#F8EFD0] px-2.5 transition hover:ring-2 hover:ring-[#C09324]/30 focus-visible:ring-2 focus-visible:ring-[#C09324]/50"
          [title]="'إضافة نقاط لـ ' + v.name" [attr.aria-label]="v.impact_points + ' نقطة، إضافة نقاط'" (click)="addPoints.emit(v)">
          <span class="text-[13px] font-bold leading-5 text-[#C09324]" aria-hidden="true">★</span>
          <span class="text-[9px] font-bold leading-[14px] text-[#80631D]">{{ v.impact_points }} نقطة</span>
          <span class="grid h-3.5 w-3.5 place-items-center rounded-full bg-[#C09324]/15 text-[10px] font-bold leading-none text-[#80631D] opacity-70 group-hover:opacity-100" aria-hidden="true">+</span>
        </button>
        <span class="flex h-[34px] items-center rounded-full bg-[#EEE9D8] px-[9px] text-[8px] leading-3 text-[#6D632C]">{{ v.completed_tasks }} مهام مكتملة</span>
      </div>

      <!-- task -->
      <label class="block text-start text-[8px] leading-3 text-muted" [attr.for]="'task-' + v._id">المهمة / منطقة التوزيع</label>
      <div class="relative mt-1.5">
        <select [id]="'task-' + v._id" class="org-select h-[38px] w-full appearance-none rounded-lg border-[0.67px] border-success/[.35] bg-paper pe-[33px] ps-3 text-[8px] leading-3 text-success outline-none focus:border-success focus:ring-0 lg:h-10"
          (change)="onTask($any($event.target))" [disabled]="savingTask()">
          @if (!task()) { <option value="" disabled selected>اختاري مهمة</option> }
          @for (r of roleOptions(); track r) { <option [value]="r" [selected]="r === task()">{{ r }}</option> }
          <option [value]="NEW_ROLE">+ إضافة دور جديد</option>
        </select>
        <img [src]="A + 'vols-chevron.svg'" alt="" class="pointer-events-none absolute end-3 top-1/2 h-[42px] w-5 -translate-y-1/2" />
      </div>

      <!-- actions -->
      <div class="mt-3 flex items-center gap-1 border-t-[0.67px] border-success/15 pt-3">
        @if (v.phone_number) {
          <a [href]="'tel:' + v.phone_number" class="flex h-[39px] min-w-0 flex-1 items-center justify-center gap-2 rounded-lg border-[0.67px] border-primary-600 bg-primary-600 text-[8px] leading-3 text-white transition hover:bg-primary-700"
            [attr.aria-label]="'اتصال مباشر بـ ' + v.name + ' ' + v.phone_number">
            <img [src]="A + 'vols-phone.svg'" alt="" width="17" height="17" /> اتصال مباشر
          </a>
        } @else {
          <span class="flex h-[39px] min-w-0 flex-1 cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-primary-600/50 text-[8px] leading-3 text-white" title="لا يوجد رقم هاتف">
            <img [src]="A + 'vols-phone.svg'" alt="" width="17" height="17" /> اتصال مباشر
          </span>
        }
        <div class="ms-[3px] flex shrink-0 gap-1">
          <button type="button" class="org-ib lg:order-last" [attr.aria-label]="suspended() ? 'إعادة تفعيل حساب ' + v.name : 'تعطيل حساب ' + v.name"
            [title]="suspended() ? 'إعادة تفعيل الحساب' : 'تعطيل الحساب'" [class.opacity-60]="busyStatus()" [disabled]="busyStatus()" (click)="toggleStatus.emit(v)">
            <img [src]="A + 'vols-btn-userx.svg'" alt="" />
            @if (suspended()) { <span class="absolute -top-1 -end-1 h-2.5 w-2.5 rounded-full border-2 border-page bg-danger"></span> }
          </button>
          <button type="button" class="org-ib" [attr.aria-label]="'إرسال إيميل إلى ' + v.name" title="إرسال إيميل" (click)="email.emit(v)">
            <img [src]="A + 'vols-btn-mail.svg'" alt="" />
          </button>
          <button type="button" class="org-ib" [attr.aria-label]="'ملاحظات خاصة عن ' + v.name" title="ملاحظات خاصة" [attr.aria-expanded]="panel() === 'notes'"
            (click)="togglePanel('notes')">
            <img [src]="A + (panel() === 'notes' ? 'vols-btn-pencil-on.svg' : 'vols-btn-pencil.svg')" alt="" />
          </button>
          <button type="button" class="org-ib" [attr.aria-label]="'آخر مشاركة لـ ' + v.name" title="آخر مشاركة" [attr.aria-expanded]="panel() === 'history'"
            (click)="togglePanel('history')">
            <img [src]="A + (panel() === 'history' ? 'vols-btn-calendar-on.svg' : 'vols-btn-calendar.svg')" alt="" />
          </button>
        </div>
      </div>

      <!-- art2: last participation -->
      @if (panel() === 'history') {
        <div class="mt-2 rounded-[9px] border-[0.67px] border-line bg-[#F5F5ED] p-[11px] animate-fade-in">
          @if (v.last_attendance) {
            <div class="flex items-start justify-between gap-2">
              <div class="flex min-w-0 items-center gap-[7px]">
                <span class="text-[7px] leading-[10px] text-muted">{{ lastDate() }}</span>
                <span class="truncate text-[8px] font-bold leading-3 text-[#6D632C]">{{ v.last_task || 'مشاركة ميدانية' }}</span>
              </div>
              <span class="shrink-0 rounded-full bg-success-soft px-1.5 py-[3px] text-[7px] leading-[10px] text-success">حاضر</span>
            </div>
            <p class="pt-px text-start text-[8px] leading-3 text-ink">{{ v.completed_tasks }} {{ v.completed_tasks === 1 ? 'مشاركة مكتملة' : 'مشاركات مكتملة' }} في تجمعاتك</p>
          } @else {
            <p class="text-start text-[8px] leading-3 text-muted">لم يُسجَّل حضور مكتمل لهذا المتطوع في تجمعاتك بعد.</p>
          }
        </div>
      }

      <!-- art3: private notes -->
      @if (panel() === 'notes') {
        <div class="mt-2 rounded-[9px] border-[0.67px] border-line bg-[#F5F5ED] p-[11px] animate-fade-in">
          <label class="block text-start text-[8px] leading-3 text-muted" [attr.for]="'note-' + v._id">ملاحظات خاصة للمنظِّمة</label>
          <textarea [id]="'note-' + v._id" rows="3" maxlength="2000" placeholder="أضيفي ملاحظة خاصة عن المتطوع"
            class="mt-[7px] h-[62px] w-full resize-none rounded-[7px] border-[0.67px] border-line bg-white px-[9px] py-2 text-[9px] leading-[15px] text-ink outline-none placeholder:text-[#49421D]/50 focus:border-primary-400 focus:ring-0"
            [value]="note()" (input)="onNote($any($event.target).value)"></textarea>
          <p class="pt-[5px] text-start text-[7px] leading-[11px]" [class]="noteState() === 'error' ? 'text-danger-text' : 'text-primary-600'" aria-live="polite">
            @switch (noteState()) {
              @case ('saving') { جارٍ الحفظ… }
              @case ('saved') { تم الحفظ }
              @case ('error') { تعذر الحفظ، حاولي مرة أخرى }
              @default { يتم الحفظ تلقائياً }
            }
          </p>
        </div>
      }
    </article>
  `,
  styles: `
    .org-ib { position: relative; display: block; width: 37px; height: 39px; flex-shrink: 0; border-radius: 8px; transition: filter .15s, transform .15s; }
    .org-ib:hover:not(:disabled) { filter: brightness(.97); transform: translateY(-1px); }
    .org-ib:focus-visible { outline: 3px solid #C8DFD2; outline-offset: 1px; }
    .org-ib img { width: 37px; height: 39px; }
    .org-select { background-image: none; }
  `,
})
export class OrgVolunteerCardComponent implements OnInit {
  private organizer = inject(OrganizerService);
  private notify = inject(NotifyService);
  private destroyRef = inject(DestroyRef);

  volunteer = input.required<OrganizerVolunteer>();
  roles = input<string[]>([]);
  busyStatus = input(false);

  addPoints = output<OrganizerVolunteer>();
  toggleStatus = output<OrganizerVolunteer>();
  email = output<OrganizerVolunteer>();
  /** "إضافة دور جديد" picked in the task dropdown */
  newRole = output<OrganizerVolunteer>();

  protected readonly A = A;
  protected readonly NEW_ROLE = NEW_ROLE;

  panel = signal<'none' | 'notes' | 'history'>('none');
  task = signal('');
  note = signal('');
  savingTask = signal(false);
  noteState = signal<'idle' | 'saving' | 'saved' | 'error'>('idle');
  private note$ = new Subject<string>();

  avatar = computed(() => mediaUrl(this.volunteer().profilePicture, '') || '');
  initials = computed(() => initialsOf(this.volunteer().name));
  suspended = computed(() => this.volunteer().account_status !== 'active');
  roleOptions = computed(() => {
    const t = this.task();
    const list = this.roles();
    return t && !list.includes(t) ? [t, ...list] : list;
  });
  lastDate = computed(() => (this.volunteer().last_attendance ? gregorianDate(this.volunteer().last_attendance as string) : ''));

  status = computed(() => {
    const v = this.volunteer();
    if (v.account_status === 'blacklisted') return { label: 'محظور', color: '#A7554E' };
    if (v.account_status === 'suspended') return { label: 'معطّل', color: '#A7554E' };
    // the list only contains volunteers with an active registration; flag long-idle veterans
    const last = v.last_attendance ? new Date(v.last_attendance).getTime() : NaN;
    if (v.completed_tasks && !isNaN(last) && Date.now() - last > INACTIVE_AFTER_DAYS * 864e5) return { label: 'غير نشط', color: '#E1AA43' };
    return { label: 'نشط', color: '#4A8266' };
  });
  statusLine = computed(() => [this.volunteer().governorate, this.status().label].filter(Boolean).join(' • '));

  ngOnInit(): void {
    this.task.set(this.volunteer().last_task || '');
    this.note.set(this.volunteer().organizer_note || '');
    const sub = this.note$.pipe(debounceTime(700)).subscribe(text => this.saveNote(text));
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  /** Called by the page after a new role was created for this volunteer. */
  setTask(role: string): void {
    this.applyTask(role);
  }

  togglePanel(p: 'notes' | 'history'): void {
    this.panel.set(this.panel() === p ? 'none' : p);
  }

  onTask(el: HTMLSelectElement): void {
    const value = el.value;
    if (value === NEW_ROLE) {
      el.value = this.task();
      this.newRole.emit(this.volunteer());
      return;
    }
    this.applyTask(value);
  }

  private applyTask(value: string): void {
    const previous = this.task();
    if (value === previous) return;
    this.task.set(value);
    this.savingTask.set(true);
    this.organizer.updateVolunteer(this.volunteer()._id, { task: value }).subscribe({
      next: () => {
        this.savingTask.set(false);
        this.notify.success(`تم تعيين مهمة "${value}" لـ ${this.volunteer().name}`);
      },
      error: e => {
        this.savingTask.set(false);
        this.task.set(previous);
        this.notify.error(e, 'تعذر حفظ المهمة');
      },
    });
  }

  onNote(text: string): void {
    this.note.set(text);
    this.noteState.set('saving');
    this.note$.next(text);
  }

  private saveNote(text: string): void {
    this.organizer.updateVolunteer(this.volunteer()._id, { organizer_note: text }).subscribe({
      next: () => this.noteState.set('saved'),
      error: () => this.noteState.set('error'),
    });
  }
}
