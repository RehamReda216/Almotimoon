import { ChangeDetectionStrategy, Component } from '@angular/core';
import { OrganizerApplicationCtaComponent } from '../../organizer-application/organizer-application-cta.component';
import { HOME_ASSETS } from '../home.data';

/**
 * "فضل الإطعام" and "المطْعِمُون" blocks + the "اعرف شروط منظم التجمعات" button (home "second section all").
 * Desktop/tablet: text right, photo left. Mobile: centred text above a full-width photo.
 */
@Component({
  selector: 'app-home-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OrganizerApplicationCtaComponent],
  host: { class: 'block' },
  template: `
    <section class="container-content flex flex-col items-center gap-6 px-4 py-2.5 md:gap-8 md:px-8 md:py-3 lg:px-0" aria-label="عن المطعمون">
      <!-- فضل الإطعام -->
      <article class="flex w-full flex-col gap-4 py-3 md:flex-row md:items-stretch md:gap-[19px]">
        <div class="flex flex-col gap-[3px] text-center md:flex-1 md:text-start">
          <h2 class="px-3 text-[36px] font-bold leading-[1.2] text-primary-600 md:py-2.5 md:text-[48px]">فضل الإطعام</h2>
          <p class="px-3 py-[17px] text-[24px] font-bold leading-[1.2] text-ink md:py-3 md:text-[32px]">في كل كبدٍ رطبةٍ أجر</p>
          <p class="px-3 text-[20px] font-bold leading-[30px] text-ink md:py-2.5 md:text-[24px] md:leading-9">
            انطلاقاً من حديث <span class="font-extrabold text-primary-700">'خيركم من أطعم الطعام'</span>، يربط المطعمون المطاعم والمطابخ المنزلية والمتطوعين بجيراننا المحتاجين<br class="hidden md:inline" />
            كل وجبة يتم تحضيرها بنفس الجودة والحب الذي تقدمه لعائلتك
          </p>
        </div>
        <img [src]="assets.aboutFeeding" alt="متطوع يقدم طبق طعام بابتسامة" width="600" height="900" loading="lazy"
          class="aspect-[2/3] w-full rounded-20 object-cover md:aspect-auto md:min-h-[448px] md:w-[315px] md:shrink-0 lg:h-[472px]" />
      </article>

      <!-- المطْعِمُون -->
      <article class="flex w-full flex-col gap-3 md:flex-row md:items-center md:gap-0 lg:gap-[63px] md:py-0 lg:min-h-[355px]">
        <div class="flex flex-col gap-2 text-center md:flex-1 md:gap-[3px] md:text-start">
          <h2 class="px-1 text-[36px] font-bold leading-[44px] text-primary-600 md:py-2.5 md:text-[48px] lg:px-3">المطْعِمُون</h2>
          <p class="px-1 text-[24px] font-bold leading-9 text-ink md:py-2.5 md:text-[32px] md:leading-[48px] lg:px-3">أكثر من وجبة - جسر من الكرامة</p>
          <p class="px-3 text-[20px] font-bold leading-[1.2] text-ink md:px-1 md:py-2.5 md:text-[24px] lg:px-3">
            انطلاقاً من حديث <span class="font-extrabold text-primary-700">'اتّقُوا النّارَ ولَو بشِقّ تَمرَة'</span>، نحن لا نقدم طعامًا فقط، بل نمدّ يدًا تحفظ الكرامة وتُشعر المحتاج أنه مرئي ومُحترم. وجبة اليوم قد تكون بداية غد
          </p>
        </div>
        <img [src]="assets.aboutMutimoon" alt="متطوعون يوزعون الوجبات على كبار السن" width="900" height="900" loading="lazy"
          class="aspect-square w-full rounded-20 object-cover md:w-[315px] md:shrink-0" />
      </article>

      <div class="flex w-full justify-center px-3 md:px-0">
        <app-organizer-application-cta />
      </div>
    </section>
  `,
})
export class HomeAboutComponent {
  readonly assets = HOME_ASSETS;
}
