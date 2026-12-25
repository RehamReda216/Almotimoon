import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meetup } from '../../../../libs/models/api.models';
import { IconComponent, MEETUP_FALLBACK_IMAGE, StarRatingComponent, timeAgo } from '../../../../libs/ui/design';
import { firstImage } from '../../../../libs/utils/format';
import { SKILLS, SkillState, hoursLabel, meetupHours, meetupPlace, meetupTitle, skillHint } from '../profile.utils';

// ─── "تجمعات شاركت فيها" card ─────────────────────────────────────────────────

@Component({
  selector: 'app-past-meetup-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, StarRatingComponent],
  host: { class: 'block' },
  template: `
    @let m = meetup();
    <article class="flex overflow-hidden rounded-[20px] border-[0.67px] border-primary-700/[.15] bg-white/[.52]">
      <a [routerLink]="['/meetups', m._id]" class="relative w-[106px] shrink-0 md:w-[130px] lg:w-[180px]" tabindex="-1" aria-hidden="true">
        <img [src]="image()" alt="" class="absolute inset-0 h-full w-full object-cover" />
      </a>
      <div class="flex min-w-0 flex-1 flex-col justify-between gap-3.5 p-3 md:p-[14px] lg:p-5">
        <div class="min-w-0">
          <p class="text-[9px] font-medium leading-5 text-[#71847A] md:text-[13px]">{{ meta() }}</p>
          <h3 class="pt-1.5 text-[16px] font-bold leading-6 text-primary-700 md:text-[20px] md:leading-[30px]">
            <a [routerLink]="['/meetups', m._id]" class="hover:underline">{{ title() }}</a>
          </h3>
          @if (place()) {
            <p class="flex items-center gap-[7px] pt-1.5 text-[10px] font-medium leading-6 text-[#61766B] md:text-[16px]">
              <app-icon name="location" [size]="22" class="shrink-0 max-md:!w-4" />{{ place() }}
            </p>
          }
        </div>

        <div class="flex flex-col gap-3 rounded-[14px] bg-warning-soft p-3 md:flex-row md:items-center md:justify-between">
          @if (m.state === 'cancelled') {
            <p class="text-[12px] font-medium leading-5 text-[#6F6959] md:text-[14px]">تم إلغاء هذا التجمع من المنظم.</p>
          } @else if (m.my_review) {
            @let r = m.my_review;
            <div>
              <p class="text-[13px] font-medium leading-6 text-ink md:text-[16px]">شكرًا على تقييمك</p>
              <p class="text-[10px] font-medium leading-5 text-[#6F6959] md:text-[13px]">
                {{ r.status === 'published' ? 'تقييمك منشور ويساعد المتطوعين الجدد.' : r.status === 'pending' ? 'تقييمك قيد المراجعة.' : 'تم استلام تقييمك.' }}
              </p>
            </div>
            <app-star-rating [value]="r.rating" [size]="20" />
          } @else {
            <div>
              <p class="text-[13px] font-medium leading-6 text-ink md:text-[16px]">تجربتك تفرق</p>
              <p class="text-[10px] font-medium leading-5 text-[#6F6959] md:text-[13px]">دقيقة واحدة تساعدنا نحسّن التجمع القادم.</p>
            </div>
            <button type="button" (click)="rate.emit(m)"
              class="h-[34px] shrink-0 rounded-xl bg-primary-700 px-[18px] text-[12px] font-bold text-white transition hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-200 md:h-11 md:rounded-[29px] md:text-[16px]">
              قيّم التجمع
            </button>
          }
        </div>
      </div>
    </article>
  `,
})
export class PastMeetupCardComponent {
  meetup = input.required<Meetup>();
  rate = output<Meetup>();
  title = computed(() => meetupTitle(this.meetup()));
  place = computed(() => meetupPlace(this.meetup()));
  image = computed(() => firstImage(this.meetup().attachments, MEETUP_FALLBACK_IMAGE));
  meta = computed(() => {
    const m = this.meetup();
    const ago = timeAgo(m.end_date || m.date);
    if (m.state === 'cancelled') return `${ago} · ملغي`;
    if (m.my_registration?.attendance === 'absent') return `${ago} · لم يتم تسجيل حضورك`;
    return `${ago} · ${hoursLabel(meetupHours(m))}`;
  });
}

// ─── "رحلتك التعلّمية" ──────────────────────────────────────────────────────────

@Component({
  selector: 'app-skills-track',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="rounded-[20px] border-[0.67px] border-primary-700/10 bg-white/[.28] px-3.5 py-[18px] shadow-[0_4px_4px_rgba(0,0,0,0.25)] lg:px-5"
      aria-labelledby="skills-title">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-3.5">
        <div class="flex items-center justify-between gap-2 lg:justify-start">
          <h2 id="skills-title" class="whitespace-nowrap text-[14px] font-bold leading-[21px] text-primary-600">رحلتك التعلّمية</h2>
          <span class="whitespace-nowrap text-[12px] font-medium leading-[18px] text-[#91A89C]">{{ earned() }} من {{ skills.length }} مهارات</span>
        </div>
        <div dir="ltr" class="h-[5px] w-full overflow-hidden rounded-full bg-primary-700/[.12] lg:w-[97px] lg:shrink-0" role="progressbar"
          [attr.aria-valuenow]="earned()" aria-valuemin="0" [attr.aria-valuemax]="skills.length" aria-label="المهارات المكتسبة">
          <div class="h-full rounded-full bg-[linear-gradient(270deg,#6CAE45_0%,#37624D_100%)] transition-[width]"
            [style.width.%]="(earned() / skills.length) * 100" [style.min-width.px]="earned() ? 0 : 13"></div>
        </div>
      </div>

      <ul class="mt-3.5 flex flex-col gap-2">
        @for (s of items(); track s.title; let i = $index) {
          <li class="flex items-center gap-3 rounded-[14px] border-[0.67px] px-3.5 py-[11px]" [class]="boxClass(s.state)">
            <span aria-hidden="true" class="max-lg:hidden text-[20px] leading-5">{{ s.emoji }}</span>
            <span aria-hidden="true" class="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[14px] font-bold lg:hidden"
              [class]="s.state === 'earned' ? 'bg-primary-100 text-primary-700' : s.state === 'next' ? 'bg-[#F5E7BE] text-[#7A5E00]' : 'bg-primary-700/[.06] text-ink'">
              {{ s.state === 'earned' ? '✓' : i + 1 }}
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-[13px] font-bold leading-5" [class]="s.state === 'earned' ? 'text-primary-700' : s.state === 'next' ? 'text-[#7A5E00]' : 'text-ink'">{{ s.title }}</p>
              <p class="text-[11px] font-medium leading-4" [class]="s.state === 'next' ? 'text-[#A57F20]' : 'text-[#91A89C]'">{{ s.hint }}</p>
            </div>
            <span class="sr-only">{{ s.state === 'earned' ? '(مكتسبة)' : '' }}</span>
          </li>
        }
      </ul>
    </section>
  `,
})
export class SkillsTrackComponent {
  attended = input(0);
  readonly skills = SKILLS;
  earned = computed(() => Math.min(SKILLS.length, Math.max(0, this.attended())));
  items = computed(() =>
    SKILLS.map((s, i) => ({
      ...s,
      state: (i < this.earned() ? 'earned' : i === this.earned() ? 'next' : 'locked') as SkillState,
      hint: skillHint(i, this.attended()),
    })),
  );

  boxClass(state: SkillState): string {
    switch (state) {
      case 'earned':
        return 'bg-primary-50 border-primary-700/20';
      case 'next':
        return 'border-[#D4AD4E]/[.45] bg-[linear-gradient(135deg,#FFFBF0_0%,#FFF4D6_100%)] shadow-[0_4px_12px_rgba(212,173,78,0.16)]';
      default:
        return 'border-primary-700/10 bg-white/60 opacity-45';
    }
  }
}

// ─── "أحنا هنا معاك" (SupportCard) ─────────────────────────────────────────────

@Component({
  selector: 'app-support-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="rounded-[24px] border-[0.67px] border-primary-700/[.15] bg-white/[.52] p-3.5 shadow-[0_4px_4px_rgba(0,0,0,0.25)] lg:p-6" aria-labelledby="support-title">
      <p class="text-[14px] font-bold leading-[21px] text-primary-600">أحنا هنا معاك</p>
      <h2 id="support-title" class="pt-1.5 text-[22px] font-bold leading-[33px] text-primary-700 lg:text-[26px] lg:leading-[39px]">التواصل والمساعدة</h2>

      <div class="mt-[18px] flex flex-col gap-2.5">
        <a [attr.href]="whatsappUrl() || null" target="_blank" rel="noopener" [attr.aria-disabled]="!whatsappUrl() || null"
          [class.pointer-events-none]="!whatsappUrl()" [class.opacity-60]="!whatsappUrl()" [class]="row + ' bg-primary-50 border-primary-700/[.12]'">
          <img src="assets/design/profile/whatsapp-badge.svg" alt="" class="-m-1 h-[50px] w-[50px] shrink-0 max-lg:h-[44px] max-lg:w-[44px]" />
          <span class="min-w-0 flex-1">
            <span class="block text-[13px] font-bold leading-[22px] text-primary-700 lg:text-[15px]">مجتمع واتساب</span>
            <span class="block text-[10px] font-medium leading-[18px] text-[#71847A] lg:text-[12px]">اسأل الفريق وشارك الخبرات</span>
          </span>
          <span aria-hidden="true" class="text-[16px] leading-6 text-[#91A89C] md:max-lg:hidden">←</span>
        </a>
        <button type="button" (click)="suggest.emit()" [class]="row + ' bg-primary-50 border-primary-700/[.12]'">
          <img src="assets/design/profile/pencil-badge.svg" alt="" class="-m-1 h-[50px] w-[50px] shrink-0 max-lg:h-[44px] max-lg:w-[44px]" />
          <span class="min-w-0 flex-1">
            <span class="block text-[13px] font-bold leading-[22px] text-primary-700 lg:text-[15px]">شاركنا اقتراحاً</span>
            <span class="block text-[10px] font-medium leading-[18px] text-[#71847A] lg:text-[12px]">فكرة صغيرة تحسن التجربة</span>
          </span>
          <span aria-hidden="true" class="text-[16px] leading-6 text-[#91A89C] md:max-lg:hidden">←</span>
        </button>
        <button type="button" (click)="report.emit()" [class]="row + ' bg-[#FFF7F4] border-[#B84C3F]/[.15]'">
          <span class="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-xl bg-white text-[20px] font-bold leading-[30px] text-[#B84C3F] shadow-[0_1px_4px_rgba(37,65,51,0.1)] max-lg:h-9 max-lg:w-9" aria-hidden="true">!</span>
          <span class="min-w-0 flex-1">
            <span class="block text-[13px] font-bold leading-[22px] text-primary-700 lg:text-[15px]">الإبلاغ عن مشكلة</span>
            <span class="block text-[10px] font-medium leading-[18px] text-[#71847A] lg:text-[12px]">تواصل مع فريق الدعم</span>
          </span>
          <span aria-hidden="true" class="text-[16px] leading-6 text-[#91A89C] md:max-lg:hidden">←</span>
        </button>
      </div>
    </section>
  `,
})
export class SupportCardComponent {
  whatsappUrl = input<string | null | undefined>(null);
  suggest = output<void>();
  report = output<void>();
  readonly row =
    'flex w-full items-center gap-3.5 rounded-2xl border-[0.67px] px-4 py-3.5 text-start transition hover:brightness-[0.98] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-200 max-lg:gap-3 max-lg:px-3 max-lg:py-2.5';
}
