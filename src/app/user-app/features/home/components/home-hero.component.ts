import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionService } from '../../../../libs/services/session.service';
import { ButtonComponent } from '../../../../libs/ui/design';
import { HOME_ASSETS } from '../home.data';

/**
 * Hero (home-guest / home-user "hero all"): headline + photo, the non-profit line and "انضم كمتطوع".
 * Desktop: text right, 520×347 photo left. Tablet/mobile: centred text above a full-width photo.
 * "انضم كمتطوع" → sign-up for guests, the meetups list for signed-in users.
 */
@Component({
  selector: 'app-home-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent],
  host: { class: 'block' },
  template: `
    <section class="container-content flex flex-col gap-3 px-4 py-2.5 md:gap-1.5 md:px-8 md:py-5 lg:px-0" aria-labelledby="home-hero-title">
      <div class="flex flex-col gap-2 lg:gap-4">
        <div class="flex flex-col gap-2 px-1 md:gap-0 md:px-2 lg:flex-row lg:items-start">
          <h1 id="home-hero-title"
            class="px-3 pt-2.5 text-center text-[32px] font-bold leading-[1.2] text-ink md:pb-2.5 md:pt-[38px] md:text-[48px] lg:flex-1 lg:px-0 lg:pt-1 lg:text-start">
            <span class="text-primary-600">حابب تعمل خير؟</span> شارك بإطعام محتاج بكرامة... من مطعمك المفضل في دقيقة واحدة
          </h1>
          <img [src]="assets.hero" alt="متطوعون يجهزون وجبات للمحتاجين" width="1010" height="673" fetchpriority="high"
            class="aspect-[3/2] w-full rounded-3xl object-cover lg:aspect-auto lg:h-[347px] lg:w-[520px] lg:shrink-0" />
        </div>
        <p class="px-3 py-2.5 text-center text-[32px] font-bold leading-[1.2] text-ink md:text-[40px] lg:px-2 lg:py-[34px] lg:text-start">
          مشروع غير ربحي - لا بيع ولا دليفري - فقط توصيل الخير لأهله
        </p>
      </div>
      <div class="flex justify-center px-3 md:pt-1.5">
        <a appBtn size="md" [routerLink]="joinLink()" class="w-full md:w-[280px] md:!min-h-12 lg:w-[310px] lg:!min-h-11">انضم كمتطوع</a>
      </div>
    </section>
  `,
})
export class HomeHeroComponent {
  private session = inject(SessionService);
  readonly assets = HOME_ASSETS;
  joinLink = computed(() => (this.session.isUser() ? '/meetups' : '/auth/register'));
}
