import { ChangeDetectionStrategy, Component, OnInit, computed, inject, output, signal } from '@angular/core';
import { AdminService, NotifyService } from '../../../../libs';
import { Feedback, FeedbackStatus, FeedbackType } from '../../../../libs/models/api.models';
import { DialogComponent } from '../../../../libs/ui/design/dialog/dialog.component';
import { numericDate } from '../../../../libs/utils/arabic-dates';
import { DASH_CARD, DashBadgeComponent, DashErrorComponent } from '../../../shared/dash-ui.components';
import { BadgeTone, initials } from '../../../shared/dash-utils';

export const FEEDBACK_TYPE: Record<FeedbackType, { label: string; tone: BadgeTone }> = {
  complaint: { label: 'شكوى', tone: 'red' },
  suggestion: { label: 'اقتراح', tone: 'green' },
  problem: { label: 'مشكلة', tone: 'amber' },
};

export const FEEDBACK_STATUS: Record<FeedbackStatus, { label: string; tone: BadgeTone }> = {
  new: { label: 'جديدة', tone: 'gold' },
  in_progress: { label: 'قيد المعالجة', tone: 'amber' },
  resolved: { label: 'تم الحل', tone: 'green' },
};

const PAGE = 4;

/** "ملاحظات واقتراحات المتطوعين" panel (dash-vols, right column). */
@Component({
  selector: 'feedback-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DashBadgeComponent, DashErrorComponent, DialogComponent],
  host: { class: 'block' },
  template: `
    <section [class]="card + ' p-4'" aria-labelledby="fb-title">
      <div class="flex items-center justify-between gap-3">
        <span class="rounded-[40px] bg-[#F5F0D8] px-3 py-[3px] text-[11px] font-bold leading-4 text-[#91843B]">{{ newCount() }} جديدة</span>
        <h2 id="fb-title" class="text-[15px] font-extrabold leading-[22px] text-ink-dash">ملاحظات واقتراحات المتطوعين</h2>
      </div>

      <div class="pt-3">
        @if (error()) {
          <dash-error [message]="error()" (retry)="reload()" />
        } @else if (loading() && !items().length) {
          <div class="space-y-2.5">@for (i of [1, 2, 3]; track i) { <div class="h-[102px] animate-pulse rounded-[18px] bg-[#FAF9F4]"></div> }</div>
        } @else {
          <ul class="flex flex-col gap-2.5">
            @for (f of items(); track f._id) {
              <li class="rounded-[18px] border-[0.67px] bg-[#FAF9F4] px-3.5 py-3"
                [class]="f.status === 'new' ? 'border-[#C4B76E] border-r-[3px]' : 'border-[rgba(55,98,77,0.09)]'">
                <div class="flex items-center gap-2.5">
                  <dash-badge [tone]="type(f).tone">{{ type(f).label }}</dash-badge>
                  <div class="min-w-0 flex-1 text-left">
                    <p class="flex items-center justify-end gap-1.5">
                      <span class="truncate text-[13px] font-bold leading-5 text-ink-dash">{{ userName(f) }}</span>
                      @if (f.status === 'new') { <span class="h-[7px] w-[7px] shrink-0 rounded-full bg-secondary-400" aria-label="غير مقروءة"></span> }
                    </p>
                    <p class="pt-0.5 text-[11px] leading-4 text-[#7A9E8A]" dir="ltr">{{ date(f.createdAt) }}</p>
                  </div>
                  <span class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F5F0D8] text-[12px] font-bold leading-[18px] text-[#91843B]">{{ letters(f) }}</span>
                </div>
                <div class="flex items-center justify-between gap-2 pt-2.5">
                  <button type="button" (click)="view(f)" class="rounded-[40px] bg-primary-700 px-[18px] py-[5px] text-[12px] font-bold leading-[18px] text-white transition hover:bg-primary-800">عرض</button>
                  @if (f.status !== 'new') {
                    <dash-badge [tone]="status(f).tone">{{ status(f).label }}</dash-badge>
                  }
                </div>
              </li>
            } @empty {
              <li class="rounded-[18px] bg-[#FAF9F4] px-4 py-8 text-center text-[12px] text-[#7A9E8A]">لا توجد ملاحظات بعد</li>
            }
          </ul>
          @if (remaining() > 0) {
            <button type="button" (click)="more()" [disabled]="loading()"
              class="mt-3 h-[34px] w-full rounded-full bg-[#F7F4EA] text-[12px] font-bold text-ink-dash transition hover:bg-primary-50 disabled:opacity-60">
              {{ loading() ? 'جارٍ التحميل…' : 'تحميل المزيد (' + remaining() + ')' }}
            </button>
          }
        }
      </div>
    </section>

    <app-dialog [(open)]="dialogOpen" size="sm" [title]="selected() ? type(selected()!).label + ' من ' + userName(selected()!) : ''" [subtitle]="selected() ? date(selected()!.createdAt) : ''">
      @if (selected(); as f) {
        <div class="space-y-3">
          <p class="rounded-[18px] border-[0.67px] border-[rgba(55,98,77,0.09)] bg-white p-3.5 text-[13px] leading-[25px] text-ink">{{ f.message }}</p>
          <dl class="grid grid-cols-2 gap-2 text-[12px]">
            @if (meetupTitle(f); as t) { <div class="col-span-2 rounded-2xl bg-white p-3"><dt class="text-[11px] text-[#7A9E8A]">التجمع</dt><dd class="pt-1 font-bold text-ink-dash">{{ t }}</dd></div> }
            @if (againstName(f); as a) { <div class="rounded-2xl bg-white p-3"><dt class="text-[11px] text-[#7A9E8A]">ضد</dt><dd class="pt-1 font-bold text-ink-dash">{{ a }}</dd></div> }
            @if (userEmail(f); as e) { <div class="rounded-2xl bg-white p-3"><dt class="text-[11px] text-[#7A9E8A]">البريد</dt><dd class="truncate pt-1 font-bold text-ink-dash" dir="ltr">{{ e }}</dd></div> }
          </dl>
          <div>
            <p class="pb-2 text-[12px] font-bold text-ink-dash">حالة المعالجة</p>
            <div class="flex flex-wrap gap-2" role="radiogroup" aria-label="حالة المعالجة">
              @for (s of statuses; track s) {
                <button type="button" role="radio" [attr.aria-checked]="f.status === s" [disabled]="saving()" (click)="setStatus(f, s)"
                  class="rounded-[40px] border-[1.33px] px-4 py-1.5 text-[12px] font-bold transition disabled:opacity-60"
                  [class]="f.status === s ? 'border-transparent bg-dash-nav-active text-white' : 'border-[rgba(55,98,77,0.09)] bg-white text-primary-700 hover:bg-primary-50'">{{ statusLabel(s) }}</button>
              }
            </div>
          </div>
          @if (userId(f); as uid) {
            <button type="button" (click)="dialogOpen.set(false); openVolunteer.emit(uid)" class="text-[12px] font-bold text-primary-600 hover:underline">عرض ملف المتطوع ←</button>
          }
        </div>
      }
    </app-dialog>
  `,
})
export class FeedbackPanelComponent implements OnInit {
  private admin = inject(AdminService);
  private notify = inject(NotifyService);
  openVolunteer = output<string>();

  readonly card = DASH_CARD;
  readonly statuses: FeedbackStatus[] = ['new', 'in_progress', 'resolved'];
  items = signal<Feedback[]>([]);
  total = signal(0);
  newCount = signal(0);
  loading = signal(false);
  error = signal('');
  page = 1;
  dialogOpen = signal(false);
  selected = signal<Feedback | null>(null);
  saving = signal(false);

  remaining = computed(() => Math.max(0, this.total() - this.items().length));

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.page = 1;
    this.items.set([]);
    this.fetch();
    this.loadNewCount();
  }

  more(): void {
    this.page += 1;
    this.fetch();
  }

  private fetch(): void {
    this.loading.set(true);
    this.error.set('');
    this.admin.feedback({ page: this.page, limit: PAGE }).subscribe({
      next: r => {
        this.items.update(list => [...list, ...r.items.filter(i => !list.some(x => x._id === i._id))]);
        this.total.set(r.pagination?.total ?? r.items.length);
        this.loading.set(false);
      },
      error: (e: { message?: string }) => { this.error.set(e?.message || 'تعذّر تحميل الملاحظات.'); this.loading.set(false); },
    });
  }

  private loadNewCount(): void {
    this.admin.feedback({ status: 'new', limit: 1 }).subscribe({
      next: r => this.newCount.set(r.pagination?.total ?? r.items.length),
      error: () => undefined,
    });
  }

  view(f: Feedback): void {
    this.selected.set(f);
    this.dialogOpen.set(true);
  }

  setStatus(f: Feedback, status: FeedbackStatus): void {
    if (f.status === status) return;
    this.saving.set(true);
    this.admin.setFeedbackStatus(f._id, status).subscribe({
      next: () => {
        const updated = { ...f, status };
        this.items.update(list => list.map(i => (i._id === f._id ? updated : i)));
        this.selected.set(updated);
        this.newCount.update(n => n + (status === 'new' ? 1 : 0) - (f.status === 'new' ? 1 : 0));
        this.saving.set(false);
        this.notify.success('تم تحديث حالة الملاحظة');
      },
      error: err => { this.saving.set(false); this.notify.error(err); },
    });
  }

  type(f: Feedback) {
    return FEEDBACK_TYPE[f.type] ?? FEEDBACK_TYPE.suggestion;
  }

  status(f: Feedback) {
    return FEEDBACK_STATUS[f.status] ?? FEEDBACK_STATUS.new;
  }

  statusLabel(s: FeedbackStatus): string {
    return s === 'new' ? 'جديدة' : FEEDBACK_STATUS[s].label;
  }

  userName(f: Feedback): string {
    return f.user && typeof f.user === 'object' ? f.user.name : 'مستخدم';
  }

  userEmail(f: Feedback): string {
    return f.user && typeof f.user === 'object' ? f.user.email ?? '' : '';
  }

  userId(f: Feedback): string | null {
    return f.user && typeof f.user === 'object' ? f.user._id : typeof f.user === 'string' ? f.user : null;
  }

  againstName(f: Feedback): string {
    return f.against_user && typeof f.against_user === 'object' ? f.against_user.name : '';
  }

  meetupTitle(f: Feedback): string {
    return f.meetup && typeof f.meetup === 'object' ? f.meetup.title_ar || f.meetup.title_en || '' : '';
  }

  letters(f: Feedback): string {
    return initials(this.userName(f));
  }

  date(d: string): string {
    return numericDate(d);
  }
}
