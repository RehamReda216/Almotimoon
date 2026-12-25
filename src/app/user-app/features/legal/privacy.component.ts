import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonComponent, IconComponent } from '../../../libs/ui/design';
import { PRIVACY_POLICY } from './privacy-content';

/**
 * /privacy (سياسة الخصوصية, linked from the footer). The terms text and styling of the Figma "signup-dialog"
 * frame (cream card, r22, eyebrow + title header, "آخر تحديث" pill, numbered sections, lock note footer),
 * laid out as a page and scaled up a little on tablet/desktop for reading.
 */
@Component({
  selector: 'app-privacy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent, IconComponent],
  template: `
    <section class="container-content px-4 pb-10 pt-6 font-tajawal md:px-8 md:pb-[60px] md:pt-10 lg:px-0">
      <article
        class="mx-auto max-w-[860px] overflow-hidden rounded-[22px] border-[0.67px] border-white/60 bg-[#FDFBF7] shadow-[0_30px_90px_rgba(11,26,17,0.12)]"
        aria-labelledby="privacy-title"
      >
        <header class="border-b-[0.67px] border-[#E7E5DD] px-7 pb-5 pt-[25px] md:px-10 md:pb-7 md:pt-9">
          <p class="text-[13px] font-medium leading-5 text-primary-600 md:text-[15px] md:leading-6">{{ p.eyebrow }}</p>
          <h1 id="privacy-title" class="pt-[3px] text-[22px] font-bold leading-[33px] text-ink-deep md:text-[30px] md:leading-[45px]">{{ p.title }}</h1>
        </header>

        <div class="px-7 pb-2.5 pt-[22px] md:px-10 md:pb-6 md:pt-8">
          <p class="inline-block rounded-full bg-primary-50 px-2.5 py-1 text-[11px] leading-[21px] text-primary-600 md:text-[13px]">{{ p.updated }}</p>
          @for (s of p.sections; track s.title; let first = $first) {
            <h2 class="text-[15px] font-bold leading-7 text-[#2D5A42] md:text-[19px] md:leading-8" [class]="first ? 'pt-2.5 md:pt-4' : 'pt-[18px] md:pt-7'">{{ s.title }}</h2>
            <p class="pt-1 text-[13px] leading-[25px] text-[#60635D] md:pt-2 md:text-[16px] md:leading-[30px]">{{ s.body }}</p>
          }
        </div>

        <footer class="flex flex-col-reverse items-stretch gap-4 border-t-[0.67px] border-[#E7E5DD] px-7 pb-[25px] pt-[18px] sm:flex-row sm:items-center sm:justify-between md:px-10">
          <p class="flex items-center justify-center gap-1.5 text-[11px] leading-4 text-[#898A83] md:text-[13px]">
            <app-icon name="lock" [size]="15" /> {{ p.note }}
          </p>
          <a appBtn="auth" size="md" routerLink="/home" class="!min-h-[49px] !rounded-[11px] !px-[18px] !text-[16px] sm:!w-[180px]">العودة للرئيسية</a>
        </footer>
      </article>
    </section>
  `,
})
export class PrivacyComponent {
  readonly p = PRIVACY_POLICY;
}
