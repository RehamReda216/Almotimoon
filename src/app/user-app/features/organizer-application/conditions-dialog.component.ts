import { ChangeDetectionStrategy, Component, model, output } from '@angular/core';
import { DialogComponent, IconComponent } from '../../../libs/ui/design';
import { ORGANIZER_CONDITIONS } from './application.data';

/**
 * "شروط الأنضمام كمنظم تجمعات" (Figma join-conditions desktop, home-article-md tablet, home-article-sm mobile).
 * Emits (accepted) when the user presses "الموافقة والبدء في التقديم".
 */
@Component({
  selector: 'app-org-conditions-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, IconComponent],
  template: `
    <app-dialog [(open)]="open" bare size="lg" ariaLabel="شروط الانضمام كمنظم تجمعات"
      panelClass="sm:!max-w-[674px] sm:!rounded-xl !border-[0.67px] !border-white/30 !shadow-[0_24px_64px_rgba(55,98,77,0.16)]">
      <div class="flex flex-col px-4 pb-6 pt-[52px] sm:px-[30px] sm:pb-[30px] sm:pt-[30px] lg:px-5 lg:pb-5 lg:pt-[52px]">
        <header class="flex flex-col items-center px-6 text-center sm:px-10">
          <p class="text-[11.84px] font-bold leading-[18px] tracking-[0.36px] text-secondary-600">خطوتك الأولى نحو صناعة الأثر</p>
          <h2 class="text-[20px] font-bold leading-[30px] text-ink sm:text-[23.2px] sm:leading-[35px] lg:text-[32px] lg:leading-[48px]">شروط الأنضمام كمنظم تجمعات</h2>
        </header>

        <ol class="mt-6 flex flex-col gap-1 lg:mt-8">
          @for (c of conditions; track c; let i = $index) {
            <li class="flex items-start gap-2 text-[16px] font-bold leading-7 text-ink lg:text-[20px] lg:leading-8">
              <span class="w-5 shrink-0 text-secondary-600" aria-hidden="true">{{ i + 1 }}.</span>
              <span>{{ c }}</span>
            </li>
          }
        </ol>

        <div class="mt-8 border-t-[0.67px] border-line-soft pt-5">
          <p class="text-center text-[12.48px] leading-[19px] text-primary-500">بالضغط على زر الموافقة، أقرّ بأنني قرأت الشروط وأوافق على الالتزام بها.</p>
          <button type="button" (click)="accept()"
            class="mt-3 flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl bg-primary-700 px-5 py-3 text-[14.08px] font-bold leading-[21px] text-page transition hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-200 lg:min-h-[54px]">
            الموافقة والبدء في التقديم
            <app-icon name="arrow-left" [size]="18" class="lg:hidden" />
          </button>
        </div>
      </div>
    </app-dialog>
  `,
})
export class OrgConditionsDialogComponent {
  open = model(false);
  accepted = output<void>();
  readonly conditions = ORGANIZER_CONDITIONS;

  accept(): void {
    this.open.set(false);
    this.accepted.emit();
  }
}
