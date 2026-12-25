import { ChangeDetectionStrategy, Component, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { AdminService, ConfirmService, NotifyService } from '../../../../libs';
import { AccountStatus, AdminVolunteerDetail, Feedback } from '../../../../libs/models/api.models';
import { DialogComponent } from '../../../../libs/ui/design/dialog/dialog.component';
import { gregorianDate, numericDate } from '../../../../libs/utils/arabic-dates';
import { DashAvatarComponent, DashBadgeComponent } from '../../../shared/dash-ui.components';
import { REFERRAL_LABELS, accountBadge, pictureUrl } from '../../../shared/dash-utils';
import { FEEDBACK_TYPE } from './feedback-panel.component';

/** dash-dialog: volunteer details (+ complaints by / against, status actions). */
@Component({
  selector: 'volunteer-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, DashAvatarComponent, DashBadgeComponent],
  template: `
    <app-dialog [(open)]="open" [bare]="true" [closable]="false" size="sm" [ariaLabel]="detail()?.name || 'بيانات المتطوع'"
      panelClass="!max-w-[480px] !rounded-[24px] !bg-[#FAF9F4] !p-[22px] border-[0.67px] border-[rgba(55,98,77,0.09)]">
      @if (detail(); as v) {
        <div class="flex items-start justify-between">
          <button type="button" (click)="open.set(false)" aria-label="إغلاق" dialogInitialFocus
            class="grid h-8 w-8 place-items-center rounded-full bg-[#F7F4EA] text-[16px] font-bold leading-6 text-primary-700 hover:bg-primary-50">×</button>
          <div class="flex items-center gap-3">
            <div class="text-left">
              <p class="text-[16px] font-extrabold leading-6 text-ink-dash">{{ v.name }}</p>
              <p class="pt-0.5 text-[12px] leading-[18px] text-[#7A9E8A]">{{ v.title || 'متطوع' }}</p>
            </div>
            <dash-avatar [name]="v.name" [src]="picture(v)" [size]="54" />
          </div>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-2.5">
          <div class="cell"><p class="lbl">تاريخ الانضمام</p><p class="val">{{ joined(v.createdAt) }}</p></div>
          <div class="cell"><p class="lbl">إجمالي النقاط</p><p class="pt-1.5 text-left text-[18px] font-extrabold leading-[27px] text-ink-dash">{{ v.impact_points ?? 0 }}</p></div>
          <div class="cell"><p class="lbl">الحالة</p><div class="pt-1.5"><dash-badge [tone]="status(v).tone">{{ status(v).label }}</dash-badge></div></div>
          <div class="cell"><p class="lbl">الترتيب</p><p class="val" dir="ltr">{{ v.rank ? '#' + v.rank : '—' }}</p></div>
          <div class="cell"><p class="lbl">مصدر التعرف</p><p class="val">{{ source(v.referral_source) }}</p></div>
          <div class="cell"><p class="lbl">رقم الهاتف</p><p class="val" dir="ltr">{{ v.phone_number || '—' }}</p></div>
          <div class="cell"><p class="lbl">التجمعات المسجّلة</p><p class="val">{{ v.registrations_count ?? 0 }}</p></div>
          <div class="cell"><p class="lbl">مرات الحضور</p><p class="val">{{ v.attended_count ?? 0 }}</p></div>
        </div>

        <p class="pt-3.5 text-left text-[13px] font-extrabold leading-5 text-ink-dash">ملاحظات المنظّم</p>
        <p class="mt-2 rounded-[18px] border-[0.67px] border-[rgba(55,98,77,0.09)] bg-white p-3.5 text-left text-[13px] leading-[25px] text-ink">{{ v.organizer_note || 'لا توجد ملاحظات.' }}</p>

        @for (group of groups(v); track group.title) {
          <p class="pt-3.5 text-left text-[13px] font-extrabold leading-5 text-ink-dash">{{ group.title }} <span class="font-bold text-[#7A9E8A]">({{ group.items.length }})</span></p>
          @if (group.items.length) {
            <ul class="mt-2 space-y-2">
              @for (f of group.items; track f._id) {
                <li class="rounded-[18px] border-[0.67px] border-[rgba(55,98,77,0.09)] bg-white p-3">
                  <div class="flex items-center justify-between gap-2">
                    <dash-badge [tone]="type(f).tone">{{ type(f).label }}</dash-badge>
                    <span class="text-[11px] text-[#7A9E8A]" dir="ltr">{{ date(f.createdAt) }}</span>
                  </div>
                  <p class="pt-1.5 text-[12px] leading-5 text-ink">{{ f.message }}</p>
                  @if (other(f, group.key); as o) { <p class="pt-1 text-[11px] text-[#7A9E8A]">{{ group.key === 'filed' ? 'ضد' : 'من' }}: {{ o }}</p> }
                </li>
              }
            </ul>
          } @else {
            <p class="mt-2 rounded-[18px] border-[0.67px] border-dashed border-[rgba(55,98,77,0.15)] p-3 text-center text-[12px] text-[#7A9E8A]">لا يوجد</p>
          }
        }

        <div class="flex flex-wrap items-center justify-start gap-2 pt-[18px]">
          <button type="button" (click)="open.set(false)" class="rounded-[40px] bg-primary-700 px-[22px] py-2 text-[12px] font-bold leading-[18px] text-white hover:bg-primary-800">إغلاق</button>
          <span class="flex-1"></span>
          @if (v.account_status === 'active' || !v.account_status) {
            <button type="button" [disabled]="busy()" (click)="setStatus(v, 'suspended')" class="rounded-[40px] bg-[#FFFBEB] px-4 py-2 text-[12px] font-bold text-[#B7791F] hover:bg-[#FEF3C7] disabled:opacity-50">إيقاف الحساب</button>
            <button type="button" [disabled]="busy()" (click)="setStatus(v, 'blacklisted')" class="rounded-[40px] bg-[#FEF2F2] px-4 py-2 text-[12px] font-bold text-[#E53935] hover:bg-[#FDE2E2] disabled:opacity-50">قائمة سوداء</button>
          } @else {
            <button type="button" [disabled]="busy()" (click)="setStatus(v, 'active')" class="rounded-[40px] bg-primary-50 px-4 py-2 text-[12px] font-bold text-primary-700 hover:bg-primary-100 disabled:opacity-50">تفعيل الحساب</button>
          }
        </div>
      } @else if (error()) {
        <div class="p-6 text-center">
          <p class="text-[13px] text-[#A44A45]">{{ error() }}</p>
          <button type="button" (click)="open.set(false)" class="mt-4 rounded-[40px] bg-primary-700 px-[22px] py-2 text-[12px] font-bold text-white">إغلاق</button>
        </div>
      } @else {
        <div class="space-y-3 p-2" aria-busy="true">
          <div class="h-14 animate-pulse rounded-2xl bg-white"></div>
          <div class="grid grid-cols-2 gap-2.5">@for (i of [1, 2, 3, 4, 5, 6]; track i) { <div class="h-16 animate-pulse rounded-2xl bg-white"></div> }</div>
        </div>
      }
    </app-dialog>
  `,
  styles: [`
    .cell { border-radius: 16px; border: 0.67px solid rgba(55, 98, 77, 0.09); background: #fff; padding: 10px 12px; }
    .lbl { text-align: left; font-size: 11px; font-weight: 500; line-height: 16px; color: #7A9E8A; }
    .val { text-align: left; padding-top: 6px; font-size: 13px; font-weight: 700; line-height: 20px; color: #1E3327; }
  `],
})
export class VolunteerDialogComponent {
  private admin = inject(AdminService);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);

  open = model(false);
  volunteerId = input<string | null>(null);
  changed = output<void>();

  detail = signal<AdminVolunteerDetail | null>(null);
  error = signal('');
  busy = signal(false);

  constructor() {
    effect(() => {
      const id = this.volunteerId();
      const isOpen = this.open();
      if (isOpen && id) untracked(() => this.load(id));
    });
  }

  private load(id: string): void {
    this.detail.set(null);
    this.error.set('');
    this.admin.volunteer(id).subscribe({
      next: d => this.detail.set(d),
      error: (e: { message?: string }) => this.error.set(e?.message || 'تعذّر تحميل بيانات المتطوع.'),
    });
  }

  async setStatus(v: AdminVolunteerDetail, status: AccountStatus): Promise<void> {
    const copy = {
      suspended: { title: 'تأكيد التوقيف', message: 'هل أنت متأكد من توقيف حساب هذا المتطوع؟', confirmText: 'تأكيد', danger: true },
      blacklisted: { title: 'إضافة إلى القائمة السوداء', message: 'لن يتمكن هذا المتطوع من تسجيل الدخول أو الانضمام للتجمعات.', confirmText: 'تأكيد', danger: true },
      active: { title: 'تفعيل الحساب', message: 'هل تريد إعادة تفعيل حساب هذا المتطوع؟', confirmText: 'تفعيل', danger: false },
    }[status];
    const ok = await this.confirm.ask({ ...copy, cancelText: 'تراجع', icon: status === 'active' ? 'check' : 'user-x' });
    if (!ok) return;
    this.busy.set(true);
    this.admin.setUserStatus(v._id, status).subscribe({
      next: () => {
        this.busy.set(false);
        this.detail.set({ ...v, account_status: status, activity: status === 'blacklisted' ? 'blacklisted' : v.activity === 'blacklisted' ? 'active' : v.activity });
        this.notify.success(status === 'active' ? 'تم تفعيل الحساب' : 'تم تحديث حالة الحساب');
        this.changed.emit();
      },
      error: err => { this.busy.set(false); this.notify.error(err); },
    });
  }

  groups(v: AdminVolunteerDetail): { key: 'filed' | 'against'; title: string; items: Feedback[] }[] {
    return [
      { key: 'filed', title: 'الشكاوى والملاحظات المقدّمة منه', items: v.feedback_filed ?? [] },
      { key: 'against', title: 'الشكاوى المقدّمة ضده', items: v.feedback_against ?? [] },
    ];
  }

  other(f: Feedback, key: 'filed' | 'against'): string {
    const u = key === 'filed' ? f.against_user : f.user;
    return u && typeof u === 'object' ? u.name ?? '' : '';
  }

  type(f: Feedback) {
    return FEEDBACK_TYPE[f.type] ?? FEEDBACK_TYPE.suggestion;
  }

  status(v: AdminVolunteerDetail) {
    return accountBadge(v.account_status, v.activity);
  }

  picture(v: AdminVolunteerDetail): string | null {
    return pictureUrl(v.profilePicture);
  }

  source(s: string | null | undefined): string {
    return s ? REFERRAL_LABELS[s] ?? s : '—';
  }

  joined(d?: string): string {
    return d ? gregorianDate(d) : '—';
  }

  date(d: string): string {
    return numericDate(d);
  }
}
