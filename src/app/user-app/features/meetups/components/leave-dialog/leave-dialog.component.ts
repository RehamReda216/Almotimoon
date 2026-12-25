import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ButtonComponent, DialogComponent } from '../../../../../libs/ui/design';
import { MeetupRegistrationService } from '../../shared/meetup-registration.service';

/**
 * "سبب الاعتذار" dialog (Figma vol-apology): heart-hands illustration, "وجودك يهمنا ممكن تقولنا السبب",
 * a mint reason box, then confirm / back. Driven by MeetupRegistrationService.leaveTarget.
 */
@Component({
  selector: 'app-leave-meetup-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, ButtonComponent],
  template: `
    <app-dialog [open]="open()" (openChange)="!$event && reg.cancelLeave()" size="sm" closeStyle="circle"
      ariaLabel="سبب الاعتذار عن التجمع" panelClass="!bg-page !px-6 !pb-[30px] !pt-[30px]">
      <div class="flex flex-col items-center gap-4 pt-6">
        <img src="assets/design/meetups/apology-hands.png" alt="" class="h-[205px] w-[204px] object-contain" />
        <h2 class="text-center text-[24px] font-medium leading-9 text-primary-700 md:text-[32px] md:leading-[48px]">وجودك يهمنا ممكن تقولنا السبب</h2>
        <label for="leave-reason" class="sr-only">سبب الاعتذار (اختياري)</label>
        <textarea id="leave-reason" rows="2" maxlength="500" dialogInitialFocus
          class="block min-h-[48px] w-full resize-none rounded-xl border border-line-input bg-primary-100 px-3 py-3 text-[14px] leading-6 text-ink placeholder:text-primary-500 focus:border-primary-600 focus:outline-none focus:ring-[3px] focus:ring-primary-100"
          placeholder="اكتب السبب هنا (اختياري)" [value]="reason()" (input)="reason.set($any($event.target).value)"></textarea>
        @if (meetupTitle()) {
          <p class="w-full text-start text-[12.8px] leading-5 text-primary-500">التجمع: {{ meetupTitle() }}</p>
        }
      </div>
      <div dialogFooter class="flex flex-col-reverse gap-3 pt-6 sm:flex-row">
        <button appBtn="outline" size="md" class="sm:flex-1" type="button" (click)="reg.cancelLeave()">تراجع</button>
        <button appBtn="danger" size="md" class="sm:flex-1" type="button" [loading]="saving()" (click)="submit()">
          {{ pending() ? 'إلغاء الطلب' : 'تأكيد الاعتذار' }}
        </button>
      </div>
    </app-dialog>
  `,
})
export class LeaveMeetupDialogComponent {
  reg = inject(MeetupRegistrationService);
  reason = signal('');
  saving = signal(false);

  open = computed(() => !!this.reg.leaveTarget());
  pending = computed(() => this.reg.leaveTarget()?.my_registration?.status === 'pending');
  meetupTitle = computed(() => {
    const m = this.reg.leaveTarget();
    return m ? m.title_ar || m.title_en || '' : '';
  });

  constructor() {
    effect(() => {
      if (this.open()) this.reason.set('');
    });
  }

  async submit(): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    try {
      await this.reg.confirmLeave(this.reason());
    } finally {
      this.saving.set(false);
    }
  }
}
