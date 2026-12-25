import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OrganizerApplication } from '../../../libs/models/api.models';
import { DialogComponent, IconComponent, IconName, clockTime, gregorianDate, weekday } from '../../../libs/ui/design';
import { APPLICATION_ASSETS } from './application.data';

interface StatusView {
  pill: string;
  pillClass: string;
  title: string;
  text: string;
  /** clock = the Figma pendingstep icon; the other states use app-icon names */
  icon: 'clock' | IconName;
  iconClass: string;
}

/**
 * The application status card. "pending" is the Figma feedback-modal-3 / pendingstep / container-sm1 frame
 * (shown right after submitting, with the real reference); the other states reuse its layout:
 * interview_scheduled (date + Google Meet link), approved (link to the organizer workspace), rejected (admin note + re-apply).
 * The prototype-only "معاينة إيميل القبول" button is intentionally left out.
 */
@Component({
  selector: 'app-org-application-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, IconComponent, RouterLink],
  template: `
    <app-dialog [(open)]="open" bare size="md" [ariaLabel]="view()?.title || 'حالة طلب الانضمام'"
      panelClass="!bg-paper sm:!max-w-[624px] !rounded-t-[28px] sm:!rounded-[28px] !border-[0.67px] !border-line-soft !shadow-[0_24px_64px_rgba(55,98,77,0.16)]">
      @if (application(); as app) {
        @if (view(); as v) {
          <div class="flex flex-col items-center px-6 pb-6 pt-6 text-center sm:px-14 sm:pb-14 sm:pt-14">
            <!-- icon -->
            <div class="relative grid h-28 w-28 shrink-0 place-items-center">
              <span class="absolute inset-0 rounded-full border-[0.67px] border-secondary-400 opacity-90" aria-hidden="true"></span>
              <span class="grid h-[75px] w-[75px] place-items-center rounded-full" [class]="v.iconClass">
                @if (v.icon === 'clock') {
                  <img [src]="assets.clock" alt="" class="h-9 w-9" />
                } @else {
                  <app-icon [name]="v.icon" [size]="36" [stroke]="1.8" />
                }
              </span>
            </div>
            <span class="mt-[13px] rounded-full px-3 py-1.5 text-[10.88px] font-bold leading-4" [class]="v.pillClass">{{ v.pill }}</span>
            <h2 class="mt-[14px] font-almarai text-[23.2px] font-bold leading-[35px] text-ink sm:text-[32px] sm:leading-[48px]">{{ v.title }}</h2>
            <p class="mt-2.5 max-w-[496px] text-[14.08px] leading-[27px] text-primary-500">{{ v.text }}</p>

            <!-- info box -->
            @switch (app.status) {
              @case ('pending') {
                <div class="mt-6 flex w-full items-start gap-3 rounded-20 border-[0.67px] border-line-soft bg-page p-4 text-start">
                  <img [src]="assets.mail" alt="" class="h-6 w-6 shrink-0" />
                  <div>
                    <p class="text-[12.8px] font-bold leading-[19px] text-ink">سنُبقيك على اطلاع</p>
                    <p class="text-[11.84px] leading-5 text-primary-500">سيتم إرسال تفاصيل موعد المقابلة ورابط الانضمام فور تحديدها عبر البريد الإلكتروني.</p>
                  </div>
                </div>
              }
              @case ('interview_scheduled') {
                <div class="mt-6 flex w-full items-start gap-3 rounded-20 border-[0.67px] border-line-soft bg-page p-4 text-start">
                  <app-icon name="calendar" [size]="24" class="shrink-0 text-secondary-600" />
                  <div>
                    <p class="text-[12.8px] font-bold leading-[19px] text-ink">موعد المقابلة</p>
                    <p class="text-[11.84px] leading-5 text-primary-500">
                      @if (interviewDate(); as d) { {{ d }} } @else { سيتم إرسال الموعد عبر البريد الإلكتروني. }
                    </p>
                  </div>
                </div>
              }
              @case ('rejected') {
                @if (app.admin_note) {
                  <div class="mt-6 flex w-full items-start gap-3 rounded-20 border-[0.67px] border-line-soft bg-page p-4 text-start">
                    <app-icon name="information-circle" [size]="24" class="shrink-0 text-secondary-600" />
                    <div>
                      <p class="text-[12.8px] font-bold leading-[19px] text-ink">ملاحظة الإدارة</p>
                      <p class="whitespace-pre-line text-[11.84px] leading-5 text-primary-500">{{ app.admin_note }}</p>
                    </div>
                  </div>
                }
              }
            }

            <!-- reference + expected time -->
            <dl class="mt-4 grid w-full grid-cols-1 sm:grid-cols-2">
              <div class="px-4 py-1.5">
                <dt class="text-[10.88px] leading-4 text-primary-500">رقم الطلب</dt>
                <dd class="text-[13.12px] font-bold leading-5 text-ink" dir="ltr">#{{ app.reference }}</dd>
              </div>
              <div class="mt-2 border-t-[0.67px] border-line-soft px-4 pb-1.5 pt-[13px] sm:mt-0 sm:border-s-[0.67px] sm:border-t-0 sm:pt-1.5">
                <dt class="text-[10.88px] leading-4 text-primary-500">{{ secondLabel() }}</dt>
                <dd class="text-[13.12px] font-bold leading-5 text-ink">{{ secondValue() }}</dd>
              </div>
            </dl>

            <!-- actions -->
            @switch (app.status) {
              @case ('interview_scheduled') {
                @if (app.interview?.meet_link; as link) {
                  <a [href]="link" target="_blank" rel="noopener noreferrer"
                    class="mt-6 flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl bg-primary-700 px-5 py-3 text-[14.08px] font-bold leading-[21px] text-page transition hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-200">
                    الانضمام عبر Google Meet
                    <app-icon name="arrow-left" [size]="18" />
                  </a>
                }
              }
              @case ('approved') {
                <a routerLink="/organizer" (click)="open.set(false)"
                  class="mt-6 flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl bg-primary-700 px-5 py-3 text-[14.08px] font-bold leading-[21px] text-page transition hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-200">
                  الانتقال إلى مساحة المنظم
                  <app-icon name="arrow-left" [size]="18" />
                </a>
              }
              @case ('rejected') {
                <button type="button" (click)="reapply.emit()"
                  class="mt-6 flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl border-[0.67px] border-primary-700 px-5 py-3 text-[14.08px] font-bold leading-[21px] text-primary-700 transition hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-200">
                  تقديم طلب جديد
                </button>
              }
            }
          </div>
        }
      }
    </app-dialog>
  `,
})
export class OrgApplicationStatusComponent {
  open = model(false);
  application = input<OrganizerApplication | null>(null);
  reapply = output<void>();
  readonly assets = APPLICATION_ASSETS;

  view = computed<StatusView | null>(() => {
    const app = this.application();
    if (!app) return null;
    switch (app.status) {
      case 'interview_scheduled':
        return {
          pill: 'تم تحديد موعد المقابلة',
          pillClass: 'bg-primary-50 text-primary-600',
          title: 'موعد مقابلتك الشخصية',
          text: 'يسعدنا التعرف عليك! انضم إلى المقابلة الشخصية في الموعد المحدد عبر Google Meet، وأرسلنا التفاصيل إلى بريدك الإلكتروني أيضًا.',
          icon: 'calendar',
          iconClass: 'bg-primary-50 text-primary-700',
        };
      case 'approved':
        return {
          pill: 'تمت الموافقة',
          pillClass: 'bg-success-soft text-success-text',
          title: 'تمت الموافقة على طلبك',
          text: 'مرحبًا بك في شبكة صُنّاع الأثر! يمكنك الآن إنشاء التجمعات وإدارة المتطوعين من مساحة المنظم.',
          icon: 'check-24',
          iconClass: 'bg-success-soft text-success',
        };
      case 'rejected':
        return {
          pill: 'لم يتم قبول الطلب',
          pillClass: 'bg-danger-soft text-danger-text',
          title: 'نعتذر، لم يتم قبول طلبك هذه المرة',
          text: 'شكرًا لاهتمامك بالانضمام كمنظم تجمعات. يمكنك مواصلة التطوع في التجمعات والتقديم مرة أخرى لاحقًا.',
          icon: 'x-mark',
          iconClass: 'bg-danger-soft text-danger',
        };
      default:
        return {
          pill: 'تم استلام الطلب بنجاح',
          pillClass: 'bg-primary-50 text-primary-600',
          title: 'طلبك قيد المراجعة لتحديد المقابلة',
          text: 'شكرًا لاهتمامك بالانضمام كمنظم تجمعات. يراجع فريقنا طلبك الآن، وسيتم إرسال تفاصيل المقابلة الشخصية (اليوم، التاريخ، والموعد) عبر البريد الإلكتروني الخاص بك قريبًا.',
          icon: 'clock',
          iconClass: 'bg-primary-50',
        };
    }
  });

  interviewDate = computed(() => {
    const d = this.application()?.interview?.date;
    if (!d) return '';
    return `${weekday(d)}، ${gregorianDate(d)} - الساعة ${clockTime(d)}`;
  });

  secondLabel = computed(() => {
    switch (this.application()?.status) {
      case 'interview_scheduled': return 'موعد المقابلة';
      case 'approved': return 'تاريخ الموافقة';
      case 'rejected': return 'تاريخ القرار';
      default: return 'المدة المتوقعة لتحديد المقابلة';
    }
  });
  secondValue = computed(() => {
    const app = this.application();
    if (!app) return '';
    switch (app.status) {
      case 'interview_scheduled':
        return app.interview?.date ? `${gregorianDate(app.interview.date)} - ${clockTime(app.interview.date)}` : 'قريبًا';
      case 'approved':
      case 'rejected':
        return gregorianDate(app.updatedAt || app.createdAt);
      default:
        return '٢–٣ أيام عمل';
    }
  });
}
