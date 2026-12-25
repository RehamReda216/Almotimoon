import { ChangeDetectionStrategy, Component, OnInit, computed, inject, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminService, ConfirmService, NotifyService } from '../../../../libs';
import { ApplicationAction, ApplicationStatus, OrganizerApplication } from '../../../../libs/models/api.models';
import { ButtonComponent } from '../../../../libs/ui/design/buttons/button.component';
import { DialogComponent } from '../../../../libs/ui/design/dialog/dialog.component';
import { TextFieldComponent } from '../../../../libs/ui/design/forms/text-field.component';
import { clockTime, gregorianDate } from '../../../../libs/utils/arabic-dates';
import { DASH_CARD, DASH_UI, DashPill } from '../../../shared/dash-ui.components';
import { BadgeTone, exportRows } from '../../../shared/dash-utils';

const STATUS: Record<ApplicationStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: 'قيد المراجعة', tone: 'gold' },
  interview_scheduled: { label: 'مقابلة مجدولة', tone: 'blue' },
  approved: { label: 'مقبول', tone: 'green' },
  rejected: { label: 'مرفوض', tone: 'red' },
};

/** Organizer applications ("طلبات الانضمام"): list, schedule interview (date + Meet link), approve, reject. No frame: built with the kit. */
@Component({
  selector: 'applications-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...DASH_UI, DialogComponent, TextFieldComponent, ButtonComponent, ReactiveFormsModule],
  host: { class: 'block' },
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <dash-filter-pills [options]="pills()" [value]="status()" (changed)="setStatus($any($event))" />
      <p class="text-[12px] text-[#7A9E8A]">{{ total() }} طلب</p>
    </div>

    @if (error()) {
      <dash-error class="mt-4" [message]="error()" (retry)="load()" />
    }

    <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      @for (a of items(); track a._id) {
        <article [class]="card + ' flex flex-col p-5'">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="truncate text-[15px] font-bold leading-[22px] text-ink-dash">{{ a.name }}</p>
              <p class="pt-0.5 text-[12px] leading-[18px] text-[#7A9E8A]">{{ a.applicant_type === 'restaurant' ? 'مطعم' : 'فرد' }} · <span dir="ltr">{{ a.reference }}</span></p>
            </div>
            <dash-badge [tone]="badge(a).tone">{{ badge(a).label }}</dash-badge>
          </div>
          <dl class="mt-4 space-y-2 border-t border-[rgba(55,98,77,0.09)] pt-3 text-[12px] leading-[18px]">
            <div class="flex justify-between gap-3"><dt class="text-[#7A9E8A]">الهاتف</dt><dd class="font-medium text-ink" dir="ltr"><a [href]="'tel:' + a.phone" class="hover:underline">{{ a.phone }}</a></dd></div>
            @if (email(a); as e) { <div class="flex justify-between gap-3"><dt class="text-[#7A9E8A]">البريد</dt><dd class="truncate font-medium text-ink" dir="ltr">{{ e }}</dd></div> }
            <div class="flex justify-between gap-3"><dt class="text-[#7A9E8A]">المحافظة</dt><dd class="font-medium text-ink">{{ a.governorate }}</dd></div>
            @if (a.address) { <div class="flex justify-between gap-3"><dt class="text-[#7A9E8A]">العنوان</dt><dd class="truncate font-medium text-ink">{{ a.address }}</dd></div> }
            <div class="flex justify-between gap-3"><dt class="text-[#7A9E8A]">تاريخ الطلب</dt><dd class="font-medium text-ink">{{ date(a.createdAt) }}</dd></div>
          </dl>
          @if (a.interview?.date) {
            <div class="mt-3 rounded-2xl bg-[#EFF6FF] p-3 text-[12px] leading-5 text-[#1E4E8C]">
              <p class="font-bold">المقابلة: {{ date(a.interview!.date!) }} · {{ time(a.interview!.date!) }}</p>
              @if (a.interview?.meet_link) { <a [href]="a.interview!.meet_link" target="_blank" rel="noopener" class="break-all underline" dir="ltr">{{ a.interview!.meet_link }}</a> }
            </div>
          }
          @if (a.admin_note) { <p class="mt-3 rounded-2xl bg-[#FEF2F2] p-3 text-[12px] text-[#A44A45]">سبب الرفض: {{ a.admin_note }}</p> }
          @if (a.status === 'pending' || a.status === 'interview_scheduled') {
            <div class="mt-auto flex flex-wrap gap-2 pt-4">
              <button type="button" (click)="openSchedule(a)" class="rounded-[40px] bg-primary-50 px-4 py-2 text-[12px] font-bold text-primary-700 hover:bg-primary-100">
                {{ a.status === 'interview_scheduled' ? 'تعديل المقابلة' : 'جدولة مقابلة' }}
              </button>
              <button type="button" [disabled]="busy() === a._id" (click)="approve(a)" class="rounded-[40px] bg-primary-700 px-4 py-2 text-[12px] font-bold text-white hover:bg-primary-800 disabled:opacity-50">قبول</button>
              <button type="button" [disabled]="busy() === a._id" (click)="reject(a)" class="rounded-[40px] bg-[#FEF2F2] px-4 py-2 text-[12px] font-bold text-[#E53935] hover:bg-[#FDE2E2] disabled:opacity-50">رفض</button>
            </div>
          }
        </article>
      } @empty {
        @if (loading()) {
          <dash-skel class="h-[260px]" /><dash-skel class="h-[260px]" /><dash-skel class="h-[260px]" />
        } @else if (!error()) {
          <p [class]="card + ' p-10 text-center text-[13px] text-[#7A9E8A] md:col-span-2 xl:col-span-3'">لا توجد طلبات</p>
        }
      }
    </div>

    <app-dialog [(open)]="scheduleOpen" size="sm" eyebrow="طلب انضمام كمنظم" title="جدولة مقابلة" [subtitle]="target()?.name ?? ''">
      <form [formGroup]="form" (ngSubmit)="schedule()" class="space-y-4" id="schedule-form">
        <app-text-field formControlName="date" type="datetime-local" label="موعد المقابلة" dir="ltr" />
        <app-text-field formControlName="meet_link" type="url" label="رابط Google Meet" placeholder="https://meet.google.com/..." dir="ltr" />
      </form>
      <div dialogFooter class="mt-6 flex gap-3">
        <button appBtn type="submit" form="schedule-form" size="md" [loading]="saving()" [disabled]="form.invalid">حفظ وإرسال الدعوة</button>
        <button appBtn="outline" type="button" size="md" (click)="scheduleOpen.set(false)">إلغاء</button>
      </div>
    </app-dialog>
  `,
})
export class ApplicationsPanelComponent implements OnInit {
  private admin = inject(AdminService);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);
  pendingChanged = output<number>();

  readonly card = DASH_CARD;
  items = signal<OrganizerApplication[]>([]);
  total = signal(0);
  loading = signal(true);
  error = signal('');
  status = signal<ApplicationStatus | ''>('pending');
  busy = signal<string | null>(null);
  scheduleOpen = signal(false);
  target = signal<OrganizerApplication | null>(null);
  saving = signal(false);

  form = new FormGroup({
    date: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    meet_link: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/^https?:\/\/\S+$/)] }),
  });

  pills = computed<DashPill[]>(() => [
    { value: 'pending', label: 'قيد المراجعة' },
    { value: 'interview_scheduled', label: 'مقابلة مجدولة' },
    { value: 'approved', label: 'مقبول' },
    { value: 'rejected', label: 'مرفوض' },
    { value: '', label: 'الكل' },
  ]);

  ngOnInit(): void {
    this.load();
  }

  setStatus(s: ApplicationStatus | ''): void {
    this.status.set(s);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.items.set([]);
    this.admin.applications({ status: this.status() || undefined, limit: 50 }).subscribe({
      next: r => {
        this.items.set(r.items);
        this.total.set(r.pagination?.total ?? r.items.length);
        this.loading.set(false);
      },
      error: (e: { message?: string }) => { this.error.set(e?.message || 'تعذّر تحميل الطلبات.'); this.loading.set(false); },
    });
  }

  openSchedule(a: OrganizerApplication): void {
    this.target.set(a);
    const d = a.interview?.date ? new Date(a.interview.date) : null;
    const local = d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
    this.form.reset({ date: local, meet_link: a.interview?.meet_link ?? '' });
    this.scheduleOpen.set(true);
  }

  schedule(): void {
    const a = this.target();
    if (!a || this.form.invalid) return;
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.act(a, { action: 'schedule', interview: { date: new Date(v.date).toISOString(), meet_link: v.meet_link.trim() } }, 'تم جدولة المقابلة وإرسال الدعوة', () => {
      this.saving.set(false);
      this.scheduleOpen.set(false);
    });
  }

  async approve(a: OrganizerApplication): Promise<void> {
    const ok = await this.confirm.ask({ title: 'قبول الطلب', message: `قبول «${a.name}» كمنظم تجمعات؟`, description: 'سيصبح الحساب منظمًا ويصله بريد الموافقة.', confirmText: 'نعم، قبول', cancelText: 'تراجع' });
    if (ok) this.act(a, { action: 'approve' }, 'تم قبول الطلب');
  }

  async reject(a: OrganizerApplication): Promise<void> {
    const note = await this.confirm.prompt({ title: 'رفض الطلب', message: `رفض طلب «${a.name}»؟`, label: 'سبب الرفض (اختياري)', confirmText: 'رفض', cancelText: 'تراجع', danger: true });
    if (note === null) return;
    this.act(a, { action: 'reject', ...(note.trim() ? { admin_note: note.trim() } : {}) }, 'تم رفض الطلب');
  }

  private act(a: OrganizerApplication, action: ApplicationAction, msg: string, done?: () => void): void {
    this.busy.set(a._id);
    this.admin.updateApplication(a._id, action).subscribe({
      next: () => {
        this.busy.set(null);
        done?.();
        this.notify.success(msg);
        this.load();
        this.pendingChanged.emit(0);
      },
      error: err => { this.busy.set(null); this.saving.set(false); this.notify.error(err); },
    });
  }

  badge(a: OrganizerApplication) {
    return STATUS[a.status] ?? STATUS.pending;
  }

  email(a: OrganizerApplication): string {
    return a.user && typeof a.user === 'object' ? a.user.email ?? '' : '';
  }

  date(d: string): string {
    return gregorianDate(d);
  }

  time(d: string): string {
    return clockTime(d);
  }

  export(kind: 'excel' | 'pdf'): void {
    exportRows(kind, 'طلبات الانضمام كمنظم', 'organizer-applications', this.items(), [
      { header: 'المرجع', value: a => a.reference },
      { header: 'الاسم', value: a => a.name },
      { header: 'النوع', value: a => (a.applicant_type === 'restaurant' ? 'مطعم' : 'فرد') },
      { header: 'الهاتف', value: a => a.phone },
      { header: 'المحافظة', value: a => a.governorate },
      { header: 'الحالة', value: a => this.badge(a).label },
      { header: 'تاريخ الطلب', value: a => gregorianDate(a.createdAt) },
    ]);
  }
}
