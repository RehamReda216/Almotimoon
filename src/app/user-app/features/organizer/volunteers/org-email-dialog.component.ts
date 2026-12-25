import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Registration, RegistrationUser } from '../../../../libs/models/api.models';
import { MeetupsService } from '../../../../libs/services/api/content.services';
import { OrganizerService } from '../../../../libs/services/api/community.services';
import { DialogComponent, NotifyService } from '../../../../libs/ui/design';

export interface EmailRecipient {
  _id: string;
  name: string;
  email?: string;
  profilePicture?: unknown;
}

/**
 * Organizer → volunteers email.
 *  mode="select"   org-d2 "إرسال إيميل للمتطوعين": checklist of [recipients] (+ اختيار الكل), pre-checked [selectedIds].
 *  mode="official" org-d5 "إرسال إيميل رسمي": subject + body only, sent to every approved registrant of [meetupId].
 */
@Component({
  selector: 'app-org-email-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DialogComponent],
  template: `
    <app-dialog [(open)]="open" look="dialog" size="md" [panelClass]="mode() === 'select' ? 'sm:!max-w-[650px]' : ''"
      [title]="mode() === 'select' ? 'إرسال إيميل للمتطوعين' : 'إرسال إيميل رسمي'" (closed)="reset()">
      <form class="flex flex-col pt-[14px]" (ngSubmit)="send()" novalidate>
        @if (mode() === 'select') {
          <div class="mb-[14px] overflow-hidden rounded-10 border-[0.67px] border-line bg-paper">
            <label class="flex h-[43px] cursor-pointer items-center gap-2 bg-[#EDF4EF] px-3">
              <input type="checkbox" class="org-cb" [checked]="allChecked()" [indeterminate]="someChecked()" (change)="toggleAll()" />
              <span class="text-[10px] font-medium leading-[15px] text-success">اختيار الكل</span>
              @if (checked().size) { <span class="ms-auto text-[10px] text-muted">{{ checked().size }} مختار</span> }
            </label>
            <ul class="scrollbar-thin max-h-[215px] overflow-y-auto">
              @for (r of recipients(); track r._id) {
                <li>
                  <label class="grid h-[43px] cursor-pointer grid-cols-[16px_1fr_1fr] items-center gap-3 border-t-[0.67px] border-line/60 px-3 hover:bg-page/60">
                    <input type="checkbox" class="org-cb" [checked]="checked().has(r._id)" (change)="toggle(r._id)" />
                    <span class="truncate text-[10px] font-bold leading-[15px] text-ink">{{ r.name }}</span>
                    <span class="truncate text-left text-[9px] leading-[14px] text-muted" dir="ltr">{{ r.email }}</span>
                  </label>
                </li>
              } @empty {
                <li class="px-3 py-4 text-center text-[10px] text-muted">لا يوجد متطوعون</li>
              }
            </ul>
          </div>
        } @else if (loadingRecipients()) {
          <p class="mb-3 text-[11px] text-muted">جاري تحميل المتطوعين المسجلين…</p>
        } @else if (officialIds().length) {
          <p class="mb-3 text-[11px] text-muted">سيُرسل إلى {{ officialIds().length }} متطوع مسجل في التجمع.</p>
        } @else {
          <p class="mb-3 text-[11px] text-danger-text">لا يوجد متطوعون معتمدون في هذا التجمع بعد.</p>
        }

        <label class="block text-start text-[11px] font-medium leading-4 text-ink-soft" for="org-mail-subject">الموضوع</label>
        <input id="org-mail-subject" name="subject" type="text" [(ngModel)]="subject" maxlength="200" autocomplete="off"
          class="mt-2 h-10 w-full rounded-lg border-[0.67px] border-[#DCE3DA] bg-paper px-3 text-[13px] text-ink outline-none focus:border-primary-500 focus:ring-0" />

        <label class="mt-[14px] block text-start text-[11px] font-medium leading-4 text-ink-soft" for="org-mail-body">نص الرسالة</label>
        <textarea id="org-mail-body" name="body" [(ngModel)]="body" rows="4" maxlength="5000"
          class="mt-2 h-[100px] w-full resize-none rounded-lg border-[0.67px] border-[#DCE3DA] bg-paper px-3 py-2 text-[13px] leading-5 text-ink outline-none focus:border-primary-500 focus:ring-0"></textarea>

        @if (error()) { <p class="mt-2 text-[11px] text-danger-text" role="alert">{{ error() }}</p> }

        <button type="submit" [disabled]="sending()" [attr.aria-busy]="sending()"
          class="mt-[14px] flex h-[51px] w-full items-center justify-center gap-2 rounded-lg bg-primary-600 text-[16px] leading-6 text-white shadow-[0_8px_20px_rgba(74,130,102,0.2)] transition hover:bg-primary-700 disabled:opacity-60">
          @if (sending()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> }
          @else { <img src="assets/design/organizer/vols-mail-send.svg" alt="" width="20" height="20" /> }
          إرسال الإيميل
        </button>
      </form>
    </app-dialog>
  `,
  styles: `
    .org-cb { appearance: none; width: 16px; height: 16px; border: 1px solid #767676; border-radius: 2px; background: #fff; display: grid; place-items: center; cursor: pointer; padding: 0; }
    .org-cb:checked, .org-cb:indeterminate { background: #4A8266; border-color: #4A8266; }
    .org-cb:checked::after { content: ''; width: 9px; height: 5px; border: 2px solid #fff; border-top: 0; border-right: 0; transform: rotate(-45deg) translate(1px, -1px); }
    .org-cb:indeterminate::after { content: ''; width: 8px; height: 2px; background: #fff; }
    .org-cb:focus-visible { outline: 3px solid #C8DFD2; outline-offset: 1px; }
    li:first-child label { border-top-width: 0; }
  `,
})
export class OrgEmailDialogComponent {
  private organizer = inject(OrganizerService);
  private meetups = inject(MeetupsService);
  private notify = inject(NotifyService);

  open = model(false);
  /** 'select' = d2 (recipient checklist from [recipients]); 'official' = d5 (all approved registrants of [meetupId]) */
  mode = input<'select' | 'official'>('select');
  recipients = input<EmailRecipient[]>([]);
  /** pre-checked ids in select mode */
  selectedIds = input<string[]>([]);
  meetupId = input<string | null>(null);
  sent = output<number>();

  subject = '';
  body = '';
  checked = signal<Set<string>>(new Set());
  officialIds = signal<string[]>([]);
  loadingRecipients = signal(false);
  sending = signal(false);
  error = signal('');

  allChecked = computed(() => this.recipients().length > 0 && this.checked().size === this.recipients().length);
  someChecked = computed(() => this.checked().size > 0 && !this.allChecked());

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const ids = this.selectedIds();
      untracked(() => {
        this.error.set('');
        this.checked.set(new Set(ids));
        if (this.mode() === 'official') this.loadOfficial();
      });
    });
  }

  private loadOfficial(): void {
    const id = this.meetupId();
    this.officialIds.set([]);
    if (!id) return;
    this.loadingRecipients.set(true);
    this.meetups.registrations(id, { status: 'approved', limit: 200 }).subscribe({
      next: page => {
        const ids = page.items
          .map((r: Registration) => (typeof r.user === 'string' ? r.user : (r.user as RegistrationUser)?._id))
          .filter((x): x is string => !!x);
        this.officialIds.set([...new Set(ids)]);
        this.loadingRecipients.set(false);
      },
      error: e => {
        this.loadingRecipients.set(false);
        this.error.set(e?.message || 'تعذر تحميل المتطوعين المسجلين');
      },
    });
  }

  toggle(id: string): void {
    const next = new Set(this.checked());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.checked.set(next);
  }

  toggleAll(): void {
    this.checked.set(this.allChecked() ? new Set() : new Set(this.recipients().map(r => r._id)));
  }

  send(): void {
    const ids = this.mode() === 'select' ? [...this.checked()] : this.officialIds();
    if (!ids.length) return this.error.set(this.mode() === 'select' ? 'اختاري متطوعًا واحدًا على الأقل' : 'لا يوجد متطوعون لإرسال الإيميل إليهم');
    if (!this.subject.trim()) return this.error.set('اكتبي موضوع الرسالة');
    if (!this.body.trim()) return this.error.set('اكتبي نص الرسالة');
    if (ids.length > 200) return this.error.set('الحد الأقصى 200 متطوع في الرسالة الواحدة');
    this.error.set('');
    this.sending.set(true);
    this.organizer.email(ids, this.subject.trim(), this.body.trim()).subscribe({
      next: () => {
        this.sending.set(false);
        this.notify.success(`تم إرسال الإيميل إلى ${ids.length} متطوع`);
        this.sent.emit(ids.length);
        this.open.set(false);
        this.reset();
      },
      error: e => {
        this.sending.set(false);
        this.error.set(e?.message || 'تعذر إرسال الإيميل');
      },
    });
  }

  reset(): void {
    this.subject = '';
    this.body = '';
    this.error.set('');
  }
}
