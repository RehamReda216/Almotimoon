import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { FeedbackType, Meetup } from '../../../../libs/models/api.models';
import { FeedbackService, SettingsService } from '../../../../libs/services/api/community.services';
import { MeetupsService } from '../../../../libs/services/api/content.services';
import { ButtonComponent, DialogComponent, NotifyService, StarRatingComponent } from '../../../../libs/ui/design';
import { DEFAULT_GUIDE, meetupTitle, parseGuide } from '../profile.utils';

/** Shared look of the vol-modal-* textareas (bg #DEEDE6, r12, 136px). */
const TEXTAREA =
  'block h-[136px] w-full resize-none rounded-xl border-[0.67px] border-line-soft bg-primary-100 px-4 py-3.5 text-[13.76px] leading-[25px] text-ink ' +
  'placeholder:text-primary-500 focus:border-primary-400 focus:outline-none focus:ring-[3px] focus:ring-primary-200/60';
const LABEL = 'mb-2 block text-[13.12px] font-bold leading-5 text-ink';

// ─── vol-modal-a: volunteer guide ─────────────────────────────────────────────

@Component({
  selector: 'app-volunteer-guide-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, ButtonComponent],
  template: `
    <app-dialog [(open)]="open" size="sm" panelClass="[&_header_h2]:font-almarai" eyebrow="قبل أن تبدأ" title="دليل المتطوع السريع" subtitle="خطوات بسيطة تساعدك على خوض تجربة تطوعية ناجحة.">
      @if (loading()) {
        <div class="flex flex-col gap-3" aria-busy="true">
          @for (i of [1, 2, 3, 4]; track i) { <div class="h-[23px] animate-pulse rounded bg-primary-50"></div> }
        </div>
      } @else {
        @for (p of intro(); track $index) { <p class="mb-3 text-[13.92px] font-bold leading-[23px] text-primary-700">{{ p }}</p> }
        <ul class="flex flex-col gap-3">
          @for (line of lines(); track $index) {
            <li class="flex items-start gap-2.5">
              <img src="assets/design/profile/check-mint.svg" alt="" class="mt-px h-[22px] w-[22px] shrink-0" />
              <span class="text-[13.92px] leading-[23px] text-primary-700">{{ line }}</span>
            </li>
          }
        </ul>
      }
      <div dialogFooter class="pt-[18px]">
        <button appBtn block size="md" class="!h-12 !rounded-xl font-almarai !text-[13.44px] !font-bold !leading-5 !text-page" (click)="open.set(false)">فهمت، لنبدأ معًا</button>
      </div>
    </app-dialog>
  `,
})
export class VolunteerGuideDialogComponent {
  private settings = inject(SettingsService);
  open = model(false);
  loading = signal(false);
  private text = signal<string | null>(null);
  private loaded = false;
  private guide = computed(() => parseGuide(this.text()));
  intro = computed(() => this.guide().intro);
  lines = computed(() => (this.guide().items.length ? this.guide().items : DEFAULT_GUIDE));

  constructor() {
    effect(() => {
      if (!this.open() || this.loaded) return;
      this.loaded = true;
      this.loading.set(true);
      this.settings
        .public()
        .pipe(finalize(() => this.loading.set(false)))
        .subscribe({ next: s => this.text.set(s?.volunteer_guide ?? null), error: () => (this.loaded = false) });
    });
  }
}

// ─── vol-modal-b / vol-modal-c: suggestion & complaint ───────────────────────

const FEEDBACK_COPY: Record<'suggestion' | 'complaint', { eyebrow: string; title: string; subtitle: string; label: string; placeholder: string; submit: string; done: string }> = {
  suggestion: {
    eyebrow: 'رأيك يصنع فرقًا',
    title: 'قدّم مقترحًا',
    subtitle: 'نستمع لأفكارك لنطوّر تجربة التطوع معًا.',
    label: 'اكتب مقترحك',
    placeholder: 'شاركنا فكرتك لتحسين تجربة التطوع...',
    submit: 'إرسال المقترح',
    done: 'شكرًا لك! وصلنا مقترحك.',
  },
  complaint: {
    eyebrow: 'خصوصيتك أولويتنا',
    title: 'تقديم شكوى',
    subtitle: 'سنراجع شكواك بعناية وسرية تامة.',
    label: 'تفاصيل الشكوى',
    placeholder: 'اكتب تفاصيل الشكوى بسرية...',
    submit: 'إرسال الشكوى',
    done: 'تم إرسال شكواك، وسيتواصل معك فريق الدعم.',
  },
};

@Component({
  selector: 'app-feedback-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, ButtonComponent, FormsModule],
  template: `
    <app-dialog [(open)]="open" size="sm" panelClass="[&_header_h2]:font-almarai" [eyebrow]="copy().eyebrow" [title]="copy().title" [subtitle]="copy().subtitle" (closed)="reset()">
      <form id="feedback-form" (ngSubmit)="submit()">
        <label [for]="'fb-' + type()" [class]="label">{{ copy().label }}</label>
        <textarea [id]="'fb-' + type()" name="message" [class]="textarea" [placeholder]="copy().placeholder" maxlength="2000"
          [ngModel]="message()" (ngModelChange)="message.set($event); error.set('')" autofocus></textarea>
        @if (error()) { <p class="mt-1.5 text-[12px] font-medium text-danger" role="alert">{{ error() }}</p> }
      </form>
      <div dialogFooter [class]="type() === 'suggestion' ? 'pt-[84px] max-sm:pt-[18px]' : 'pt-[18px]'">
        <button appBtn block size="md" type="submit" form="feedback-form" class="!h-12 !rounded-xl font-almarai !text-[13.44px] !font-bold !leading-5 !text-page" [loading]="sending()">{{ copy().submit }}</button>
      </div>
    </app-dialog>
  `,
})
export class FeedbackDialogComponent {
  private feedback = inject(FeedbackService);
  private notify = inject(NotifyService);
  open = model(false);
  type = input<'suggestion' | 'complaint'>('suggestion');
  readonly textarea = TEXTAREA;
  readonly label = LABEL;
  copy = computed(() => FEEDBACK_COPY[this.type()]);
  message = signal('');
  error = signal('');
  sending = signal(false);

  submit(): void {
    const text = this.message().trim();
    if (text.length < 5) {
      this.error.set('اكتب 5 أحرف على الأقل');
      return;
    }
    this.sending.set(true);
    this.feedback
      .send(this.type() as FeedbackType, text)
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: () => {
          this.notify.success(this.copy().done);
          this.open.set(false);
          this.reset();
        },
        error: err => this.notify.error(err),
      });
  }

  reset(): void {
    this.message.set('');
    this.error.set('');
  }
}

// ─── vol-modal-d: rate a past meetup ──────────────────────────────────────────

@Component({
  selector: 'app-rate-meetup-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, ButtonComponent, StarRatingComponent, FormsModule],
  template: `
    <app-dialog [(open)]="open" size="sm" panelClass="[&_header_h2]:font-almarai" eyebrow="ساعدنا لنقدّم الأفضل" title="قيّم تجربتك معنا"
      subtitle="ملاحظاتك تساعدنا على تحسين تجارب التطوع القادمة." (closed)="reset()">
      <form id="rate-form" (ngSubmit)="submit()" class="flex flex-col gap-[18px]">
        @if (meetup(); as m) { <p class="sr-only">تقييم {{ title(m) }}</p> }
        <fieldset>
          <legend class="text-[13.12px] font-bold leading-5 text-ink">كيف كانت تجربتك؟</legend>
          <app-star-rating editable [size]="28" [(value)]="rating" ariaLabel="كيف كانت تجربتك؟" (valueChange)="error.set('')" />
          @if (error()) { <p class="mt-1 text-[12px] font-medium text-danger" role="alert">{{ error() }}</p> }
        </fieldset>
        <div>
          <label for="rate-comment" [class]="label">شاركنا ملاحظاتك</label>
          <textarea id="rate-comment" name="comment" [class]="textarea" placeholder="اكتب لنا ما أعجبك وما يمكن تحسينه..." maxlength="1000"
            [(ngModel)]="comment"></textarea>
        </div>
      </form>
      <div dialogFooter class="pt-9 max-sm:pt-[18px]">
        <button appBtn block size="md" type="submit" form="rate-form" class="!h-12 !rounded-xl font-almarai !text-[13.44px] !font-bold !leading-5 !text-page" [loading]="sending()">إرسال التقييم</button>
      </div>
    </app-dialog>
  `,
})
export class RateMeetupDialogComponent {
  private meetups = inject(MeetupsService);
  private notify = inject(NotifyService);
  open = model(false);
  meetup = input<Meetup | null>(null);
  rated = output<{ meetupId: string; rating: number; comment: string }>();
  readonly textarea = TEXTAREA;
  readonly label = LABEL;
  readonly title = meetupTitle;
  rating = signal<number | null>(0);
  comment = '';
  error = signal('');
  sending = signal(false);

  submit(): void {
    const m = this.meetup();
    const rating = this.rating() ?? 0;
    if (!m) return;
    if (rating < 1) {
      this.error.set('اختر عدد النجوم');
      return;
    }
    const comment = this.comment.trim();
    this.sending.set(true);
    this.meetups
      .addReview(m._id, rating, comment || undefined)
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: () => {
          this.notify.success('شكرًا لتقييمك! سيظهر بعد مراجعته.');
          this.rated.emit({ meetupId: m._id, rating, comment });
          this.open.set(false);
          this.reset();
        },
        error: err => this.notify.error(err),
      });
  }

  reset(): void {
    this.rating.set(0);
    this.comment = '';
    this.error.set('');
  }
}

// ─── vol-apology: reason for cancelling a booking ────────────────────────────

@Component({
  selector: 'app-cancel-booking-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, ButtonComponent, FormsModule],
  template: `
    <app-dialog [(open)]="open" size="sm" ariaLabel="إلغاء الحجز" panelClass="!px-6 !pb-[30px] !pt-[30px] sm:!rounded-[24px]" (closed)="reason = ''">
      <form (ngSubmit)="submit()" class="flex flex-col items-center gap-4 pt-10">
        <img src="assets/design/profile/apology-hands.png" alt="" class="h-[205px] w-[204px] object-contain" />
        <h2 class="text-center text-[24px] font-medium leading-9 text-primary-700 sm:text-[32px] sm:leading-[48px]">وجودك يهمنا ممكن تقولنا السبب</h2>
        @if (meetup(); as m) { <p class="sr-only">إلغاء حجزك في {{ title(m) }}</p> }
        <label for="cancel-reason" class="sr-only">سبب الإلغاء</label>
        <input id="cancel-reason" name="reason" [(ngModel)]="reason" maxlength="500" autofocus placeholder="اكتب السبب (اختياري)"
          class="h-12 w-full rounded-xl border border-line-input bg-primary-100 px-2.5 text-[13.44px] text-ink placeholder:text-primary-500 focus:border-primary-400 focus:outline-none focus:ring-[3px] focus:ring-primary-200/60 sm:w-[455px]" />
        <button appBtn="danger-outline" size="md" type="submit" class="!rounded-[37px] !px-6" [loading]="busy()">تأكيد إلغاء الحجز</button>
      </form>
    </app-dialog>
  `,
})
export class CancelBookingDialogComponent {
  open = model(false);
  meetup = input<Meetup | null>(null);
  busy = input(false);
  confirmed = output<string>();
  readonly title = meetupTitle;
  reason = '';

  submit(): void {
    this.confirmed.emit(this.reason.trim());
  }
}
