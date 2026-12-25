import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DS_ASSETS, IconComponent, SiteFooterComponent } from '../../../../../libs/ui/design';
import { DESKTOP_QUERY, mediaSignal } from '../../shared/auth-utils';

/**
 * One layout for every auth screen.
 *  - `classic` (login-4 / login-tab / login-mobile): card with the logo + heart illustration, site footer below.
 *      ≥1024: 828-wide card, form 388 | illustration 376. 640–1023: 585 card, form 260 | 290. <768: stacked.
 *  - `flow` (login-1/2/5/6, signup-2/3/4 on desktop; auth-t* / auth-m* below 1024):
 *      ≥1024: 950-wide card, form 510 | illustration 376, site footer.
 *      <1024: full page, logo on top, optional 3-step progress, content centred, no footer.
 *  - `hybrid` (sign-up form): classic card on desktop (signup-1), flow page below (auth-t1 / signup-m1).
 */
@Component({
  selector: 'app-auth-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink, IconComponent, SiteFooterComponent],
  host: { class: 'block' },
  template: `
    <div class="flex min-h-screen flex-col" [class]="mode() === 'flow' ? 'bg-[#FDFBF7]' : 'bg-page'">
      @if (mode() === 'flow') {
        <div class="flex min-h-screen flex-col px-5 pb-[35px] pt-[25px] sm:px-[52px]">
          <div class="flex justify-center pb-[18px]">
            <a routerLink="/home" aria-label="مطعمون - الصفحة الرئيسية"><img [src]="logo" alt="مطعمون" class="h-[65px] w-[155px] object-contain" /></a>
          </div>
          @if (steps().length) {
            <ol class="mx-auto flex w-full max-w-[580px] items-center pb-8" aria-label="خطوات">
              @for (s of steps(); track $index; let i = $index; let last = $last) {
                <li class="flex items-center" [class.flex-1]="!last" [attr.aria-current]="i + 1 === step() ? 'step' : null">
                  <span class="flex shrink-0 items-center gap-[7px]">
                    <span class="grid h-7 w-7 place-items-center rounded-full border-[0.67px] text-[11px] font-medium leading-4"
                      [class]="i + 1 <= step() ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-[#D8D7CF] bg-white text-[#9C9A93]'">
                      @if (i + 1 < step()) { <app-icon name="check-sm" [size]="14" label="مكتمل" /> } @else { {{ digits[i] }} }
                    </span>
                    <span class="hidden text-[12px] leading-[18px] sm:inline" [class]="i + 1 <= step() ? 'text-primary-700' : 'text-[#9C9A93]'">{{ s }}</span>
                  </span>
                  @if (!last) {
                    <span class="mx-[7px] h-px flex-1 sm:mx-2.5" [class]="i + 1 < step() ? 'bg-[#8EB39F]' : 'bg-[#DFDED7]'" aria-hidden="true"></span>
                  }
                </li>
              }
            </ol>
          }
          <div class="flex flex-1 justify-center" [class.items-center]="align() === 'center'" [class.items-start]="align() === 'top'">
            <div class="w-full max-w-[580px] py-6">
              <ng-container *ngTemplateOutlet="body" />
            </div>
          </div>
        </div>
      } @else {
        <main class="flex flex-1 flex-col items-center px-3 pb-10 pt-6 sm:pb-12 sm:pt-12 lg:px-6 lg:pb-[62px] lg:pt-[100px]">
          <div class="flex h-fit w-full flex-col items-center gap-4 rounded-10 bg-page p-2.5 shadow-[0_12px_32px_-4px_rgba(0,0,0,0.12)]
            sm:flex-row sm:items-stretch sm:px-2.5 sm:py-[50px]
            lg:min-h-[763px] lg:w-auto lg:gap-6 lg:rounded-20 lg:px-5 lg:py-[70px]"
            [class]="mode() === 'wide' ? 'max-w-[402px] sm:max-w-[700px] lg:max-w-none' : 'max-w-[402px] sm:max-w-[585px] lg:max-w-none'">
            <!-- brand side (right in RTL, on top on mobile) -->
            <div class="flex w-full shrink-0 flex-col items-center gap-4 py-[25px] sm:w-[290px] sm:justify-start sm:gap-8 sm:py-0 lg:w-[376px] lg:gap-0 lg:py-[50px]">
              <a routerLink="/home" class="grid h-[147px] w-[289px] place-items-center sm:h-[110px] lg:h-[147px]" aria-label="مطعمون - الصفحة الرئيسية">
                <img [src]="logo" alt="مطعمون" class="w-[245px]" />
              </a>
              <img [src]="heart" alt="" aria-hidden="true" class="w-[289px] sm:w-[290px] lg:w-[376px]" />
            </div>
            <div class="flex w-full flex-col px-2.5"
              [class]="mode() === 'wide' ? 'sm:w-[360px] lg:w-[510px] lg:px-0' : 'sm:w-[260px] lg:w-[388px]'"
              [class.justify-center]="align() === 'center'">
              <ng-container *ngTemplateOutlet="body" />
            </div>
          </div>
          <ng-container *ngTemplateOutlet="after" />
        </main>
        @if (footer()) { <app-site-footer /> }
      }
    </div>
    <ng-template #body><ng-content /></ng-template>
    <!-- optional small links under the classic card (e.g. kitchen sign-in) -->
    <ng-template #after><ng-content select="[afterCard]" /></ng-template>
  `,
})
export class AuthShellComponent {
  look = input<'classic' | 'flow' | 'hybrid'>('classic');
  /** Progress labels for the flow look below 1024px (e.g. بياناتك / التحقق / التعارف). */
  steps = input<readonly string[]>([]);
  step = input(1);
  /** Vertical alignment of the content. */
  align = input<'center' | 'top'>('center');
  footer = input(true);

  readonly logo = DS_ASSETS.logo;
  readonly heart = DS_ASSETS.illustrations.heartHands;
  readonly digits = ['١', '٢', '٣', '٤', '٥'];
  private desktop = mediaSignal(DESKTOP_QUERY);

  /** classic = 388 form card · wide = 510 form card · flow = full-page app look (below 1024). */
  mode = computed<'classic' | 'wide' | 'flow'>(() => {
    const look = this.look();
    if (look === 'classic') return 'classic';
    if (!this.desktop()) return 'flow';
    return look === 'flow' ? 'wide' : 'classic';
  });
}
