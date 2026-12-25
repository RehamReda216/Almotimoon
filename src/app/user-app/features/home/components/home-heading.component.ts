import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Home section title with solid #4A8266 lines ("أثرنا معاً", "التجمعات القادمة").
 * Desktop: lines fill the row (gap 26). Tablet: fixed lines (lineMd px). Mobile: 80–100px lines, 24px title.
 */
@Component({
  selector: 'app-home-heading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="flex items-center justify-center gap-2.5 sm:gap-6 lg:gap-[26px]">
      <span class="h-px w-20 shrink bg-primary-600 sm:w-[100px] md:w-[var(--line-md)] lg:w-auto lg:flex-1" [style.--line-md]="lineMd() + 'px'" aria-hidden="true"></span>
      <h2 [class]="large() ? titleBase + ' lg:text-[36px]' : titleBase">{{ title() }}</h2>
      <span class="h-px w-20 shrink bg-primary-600 sm:w-[100px] md:w-[var(--line-md)] lg:w-auto lg:flex-1" [style.--line-md]="lineMd() + 'px'" aria-hidden="true"></span>
    </div>
  `,
})
export class HomeHeadingComponent {
  title = input.required<string>();
  /** Line width on tablet (Figma: 220 for أثرنا معاً, 160 for التجمعات القادمة). */
  lineMd = input(220);
  /** 36px on desktop (أثرنا معاً) instead of 34px. */
  large = input(false);
  readonly titleBase = 'shrink-0 text-center text-[24px] font-bold leading-[1.2] text-ink md:text-[34px] lg:min-w-[413px]';
}
