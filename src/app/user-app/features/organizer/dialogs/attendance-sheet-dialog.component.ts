import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { AttendanceStatus, Meetup, Registration, RegistrationUser } from '../../../../libs/models/api.models';
import { MeetupsService } from '../../../../libs/services/api/content.services';
import { DialogComponent, IconComponent, NotifyService, SkeletonComponent } from '../../../../libs/ui/design';
import { AppError } from '../../../../libs/utils/errors';
import { mediaUrl } from '../../../../libs/utils/format';
import { TRUST_MARKS_TO_VERIFY } from '../../../../libs/utils/labels';
import { ORG_PRIMARY_BTN } from './org-dialog.styles';

interface SheetRow {
  id: string;
  name: string;
  avatar: string;
  attendance: AttendanceStatus;
  /** organizer's trust mark for this meetup (only for present volunteers) */
  trustMark: boolean;
  /** already added to the volunteer's account: locked */
  awarded: boolean;
}

/**
 * org-d3 "كشف الحضور الرقمي": mark each approved volunteer present / absent and, for present ones,
 * optionally give a trust mark (commitment and good conduct). One mark per meetup; 4 marks from
 * 4 meetups make a new volunteer "verified". Marks and +10 points are added when the meetup ends.
 *   <app-attendance-sheet-dialog [(open)]="sheetOpen" [meetup]="m" (saved)="onSaved($event)" />
 */
@Component({
  selector: 'app-attendance-sheet-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, IconComponent, SkeletonComponent],
  template: `
    <app-dialog [(open)]="open" look="dialog" title="كشف الحضور الرقمي" panelClass="sm:!max-w-[650px]">
      <div class="flex flex-col pt-[22px]">
        <p class="rounded-lg bg-primary-100 p-[11px] text-center text-[11px] leading-4 text-success">يرجى تحديد حالة الحضور لكل متطوع ميدانياً</p>
        <p class="mt-2 flex items-start gap-1.5 rounded-lg bg-warning-soft p-[11px] text-[11px] leading-4 text-[#6D632C]">
          <app-icon name="star" [size]="16" class="shrink-0 text-warning" />
          <span>امنح «علامة ثقة» للمتطوع الحاضر الملتزم وحسن التعامل. علامة واحدة لكل تجمع، وعند جمع {{ marksToVerify }} علامات من {{ marksToVerify }} تجمعات يصبح المتطوع موثّقًا ويمكنه طلب الوجبات.</span>
        </p>

        <div class="flex flex-col items-center gap-1 px-2 py-4" aria-live="polite">
          <p class="text-[25px] font-bold leading-[38px] text-success" dir="ltr">{{ presentCount() }}/{{ rows().length }}</p>
          <p class="text-[10px] leading-[15px] text-muted">حاضرون حتى الآن · {{ markedCount() }} علامات ثقة</p>
        </div>

        @if (loading()) {
          <div class="flex flex-col gap-3 pb-5">
            @for (i of [1, 2, 3, 4]; track i) { <app-skeleton class="h-[46px] w-full rounded-lg" /> }
          </div>
        } @else if (loadError()) {
          <div class="flex flex-col items-center gap-3 py-8 text-center">
            <p class="text-[13px] text-danger-text">{{ loadError() }}</p>
            <button type="button" class="rounded-lg border-[0.67px] border-line px-4 py-2 text-[12px] text-ink hover:bg-white" (click)="load()">إعادة المحاولة</button>
          </div>
        } @else if (!rows().length) {
          <div class="flex flex-col items-center gap-2 py-10 text-center">
            <app-icon name="users" [size]="28" class="text-primary-500" />
            <p class="text-[13px] font-medium text-ink">لا يوجد متطوعون مسجلون في هذا التجمع بعد</p>
            <p class="text-[11px] text-muted">سيظهر هنا كل متطوع تتم الموافقة على تسجيله.</p>
          </div>
        } @else {
          <ul class="pb-5">
            @for (r of rows(); track r.id) {
              <li class="flex min-h-[59px] items-center gap-2.5 border-t-[0.67px] border-line py-3 last:border-b-[0.67px] sm:py-0">
                @if (r.avatar) {
                  <img [src]="r.avatar" [alt]="r.name" class="h-[34px] w-[34px] shrink-0 rounded-full object-cover" />
                } @else {
                  <span class="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-[#E1EEE7] text-[11px] leading-4 text-success" aria-hidden="true">{{ r.name.charAt(0) }}</span>
                }
                <span class="min-w-0 flex-1 truncate text-[11px] font-bold leading-4 text-[#49421D]">{{ r.name }}</span>
                <button type="button" role="switch" [attr.aria-checked]="r.trustMark" (click)="toggleMark(r.id)"
                  [disabled]="r.attendance !== 'present' || r.awarded"
                  [attr.title]="r.awarded ? 'أضيفت علامة الثقة إلى حساب المتطوع' : r.attendance !== 'present' ? 'حدد الحضور أولاً' : 'علامة ثقة: التزام وحسن تعامل'"
                  class="inline-flex h-[35px] shrink-0 items-center justify-center gap-1.5 rounded-lg border-[0.67px] px-2.5 text-[9px] leading-[14px] transition disabled:cursor-not-allowed"
                  [class]="r.trustMark ? 'border-warning bg-warning-soft text-[#6D632C]' : 'border-line text-[#49421D]/70 hover:bg-white disabled:opacity-40'">
                  <app-icon name="star" [size]="16" [class]="r.trustMark ? 'text-warning' : ''" />
                  <span>علامة ثقة</span>
                </button>
                <div class="flex shrink-0 gap-1.5" role="radiogroup" [attr.aria-label]="'حضور ' + r.name">
                  <button type="button" role="radio" [attr.aria-checked]="r.attendance === 'absent'" (click)="mark(r.id, 'absent')"
                    class="inline-flex h-[35px] items-center justify-center gap-2 rounded-lg border-[0.67px] px-2.5 text-[9px] leading-[14px] transition"
                    [class]="r.attendance === 'absent' ? 'border-danger/40 bg-danger-soft text-danger-text' : 'border-line text-[#49421D] hover:bg-white'">
                    <span>غائب</span><app-icon name="x-mark" [size]="20" [stroke]="1.5" />
                  </button>
                  <button type="button" role="radio" [attr.aria-checked]="r.attendance === 'present'" (click)="mark(r.id, 'present')"
                    class="inline-flex h-[35px] items-center justify-center gap-2 rounded-lg border-[0.67px] px-2.5 text-[9px] leading-[14px] transition"
                    [class]="r.attendance === 'present' ? 'border-primary-600 bg-primary-600 text-white' : 'border-line text-[#49421D] hover:bg-white'">
                    <span>حاضر</span><app-icon name="check" [size]="20" />
                  </button>
                </div>
              </li>
            }
          </ul>
        }

        @if (saveError()) { <p class="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] text-danger-text" role="alert">{{ saveError() }}</p> }
      </div>

      <div dialogFooter>
        <button type="button" [class]="primaryBtn + ' w-full'" [disabled]="saving() || loading() || !rows().length" [attr.aria-busy]="saving()" (click)="save()">
          @if (saving()) { <span class="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> }
          حفظ كشف الحضور
        </button>
      </div>
    </app-dialog>
  `,
})
export class AttendanceSheetDialogComponent {
  private meetups = inject(MeetupsService);
  private notify = inject(NotifyService);

  open = model(false);
  meetup = input<Meetup | null>(null);
  /** emitted after a successful save with the updated present count */
  saved = output<{ meetupId: string; present: number; total: number }>();

  protected readonly primaryBtn = ORG_PRIMARY_BTN;
  rows = signal<SheetRow[]>([]);
  loading = signal(false);
  loadError = signal('');
  saving = signal(false);
  saveError = signal('');
  presentCount = computed(() => this.rows().filter(r => r.attendance === 'present').length);
  markedCount = computed(() => this.rows().filter(r => r.trustMark).length);
  protected readonly marksToVerify = TRUST_MARKS_TO_VERIFY;

  constructor() {
    effect(() => {
      if (this.open() && this.meetup()) untracked(() => this.load());
    });
  }

  load(): void {
    const m = this.meetup();
    if (!m) return;
    this.loading.set(true);
    this.loadError.set('');
    this.saveError.set('');
    this.rows.set([]);
    this.meetups.registrations(m._id, { status: 'approved', limit: 500 }).subscribe({
      next: page => {
        this.rows.set(page.items.map(r => this.toRow(r)));
        this.loading.set(false);
      },
      error: (e: AppError) => {
        this.loadError.set(e?.message || 'تعذر تحميل قائمة المتطوعين');
        this.loading.set(false);
      },
    });
  }

  private toRow(r: Registration): SheetRow {
    const u: Partial<RegistrationUser> = typeof r.user === 'object' && r.user ? r.user : {};
    return {
      id: r._id, name: u.name || 'متطوع', avatar: u.profilePicture?.url ? mediaUrl(u.profilePicture, '') : '', attendance: r.attendance ?? 'pending',
      trustMark: !!r.trust_mark || !!r.trust_mark_awarded, awarded: !!r.trust_mark_awarded,
    };
  }

  mark(id: string, attendance: AttendanceStatus): void {
    this.rows.update(list => list.map(r => {
      if (r.id !== id || r.awarded) return r;
      const next: AttendanceStatus = r.attendance === attendance ? 'pending' : attendance;
      return { ...r, attendance: next, trustMark: next === 'present' && r.trustMark };
    }));
  }

  toggleMark(id: string): void {
    this.rows.update(list => list.map(r => (r.id === id && r.attendance === 'present' && !r.awarded ? { ...r, trustMark: !r.trustMark } : r)));
  }

  save(): void {
    const m = this.meetup();
    if (!m || this.saving() || !this.rows().length) return;
    this.saving.set(true);
    this.saveError.set('');
    const items = this.rows().map(r => ({ registration_id: r.id, attendance: r.attendance, trust_mark: r.attendance === 'present' && r.trustMark }));
    this.meetups.saveAttendance(m._id, items).subscribe({
      next: () => {
        this.saving.set(false);
        this.notify.success('تم حفظ كشف الحضور');
        this.saved.emit({ meetupId: m._id, present: this.presentCount(), total: this.rows().length });
        this.open.set(false);
      },
      error: (e: AppError) => {
        this.saving.set(false);
        this.saveError.set(e?.message || 'تعذر حفظ كشف الحضور');
      },
    });
  }
}
