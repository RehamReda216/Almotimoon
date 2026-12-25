import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { User } from '../../../../libs/models/api.models';
import { AvatarComponent } from '../../../../libs/ui/design';
import { mediaUrl } from '../../../../libs/utils/format';

/** vol-hero "ProfileHero": greeting, title · governorate, completion link, avatar, tip box and the guide pill. */
@Component({
  selector: 'app-profile-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, AvatarComponent],
  host: { class: 'block' },
  template: `
    <section
      class="flex flex-col items-center gap-[30px] rounded-[26px] border-[0.67px] border-primary-700/[.18] px-3 py-[34px] shadow-hero
             bg-[linear-gradient(315deg,rgba(239,246,242,0.4)_1%,rgba(239,246,242,0.4)_50%,rgba(157,200,179,0.4)_80%)]
             md:flex-row md:justify-between md:bg-profile-hero md:px-[38px]"
      aria-label="الملف الشخصي">
      <!-- identity (right in RTL) -->
      <div class="flex flex-col items-center gap-[22px] md:flex-row">
        <app-avatar [src]="avatar()" [name]="user().name" [size]="96" ring="mint" online />
        <div class="flex flex-col items-center md:items-start">
          <h1 class="text-center text-[27px] font-bold leading-10 text-primary-700 md:text-start lg:text-[34px] lg:leading-[51px]">
            <span class="lg:hidden">أهلاً بيك، </span><span class="max-lg:hidden">أهلا بيك، </span>{{ user().name }}
          </h1>
          @if (subtitle()) {
            <p class="pb-2 pt-[5px] text-center text-[16px] font-medium leading-6 text-[#60766B] lg:pb-0 lg:pt-3">{{ subtitle() }}</p>
          }
          <a routerLink="/profile/edit"
            class="border-b border-primary-700 text-[12px] font-bold leading-[18px] text-primary-700 transition hover:text-primary-600 md:text-[16px] md:leading-6 lg:mt-3">
            @if (completion() < 100) { من فضلك أكمل ملفك الشخصي {{ completion() }}% } @else { تعديل ملفك الشخصي }
          </a>
        </div>
      </div>

      <!-- tip + guide (left in RTL) -->
      <div class="flex flex-col items-center gap-3 md:w-[232px] md:items-start lg:w-[331px]">
        <p class="rounded-xl bg-page px-[13px] py-[11px] text-[13px] font-bold leading-5 text-primary-700 shadow-[3px_1px_0_0_#D9B65C]
                  md:px-[18px] md:py-3.5 md:text-[16px] md:leading-6 lg:w-full">
          كل مشاركة تقرّبك من مهارة جديدة وشهادة أثر موثّقة.
        </p>
        <button type="button" (click)="guide.emit()"
          class="inline-flex items-center gap-[7px] rounded-full border-[0.67px] border-primary-700/20 bg-page px-[15px] py-[7px] text-[13px] font-bold leading-5 text-primary-700 transition hover:bg-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-200">
          <span aria-hidden="true" class="max-lg:hidden">📋</span>
          دليل المتطوع
          <span aria-hidden="true" class="opacity-60 lg:opacity-60">←</span>
        </button>
      </div>
    </section>
  `,
})
export class ProfileHeroComponent {
  user = input.required<User>();
  completion = input(0);
  guide = output<void>();

  avatar = computed(() => (this.user().profilePicture?.url ? mediaUrl(this.user().profilePicture) : null));
  subtitle = computed(() => [this.user().title, this.user().governorate].filter(Boolean).join(' · '));
}
