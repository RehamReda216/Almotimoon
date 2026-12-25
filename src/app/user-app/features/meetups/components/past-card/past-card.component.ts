import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meetup, Review } from '../../../../../libs/models/api.models';
import { MEETUP_FALLBACK_IMAGE, StarRatingComponent, hijriDate, timeAgo } from '../../../../../libs/ui/design';
import { firstImage } from '../../../../../libs/utils/format';
import { meetupTitle, volunteersLabel } from '../../shared/meetup-helpers';

/**
 * "PastCard" of the meetups page: photo with the volunteer count, title, hijri date ("24 محرم"),
 * and a carousel of published reviews (stars, "1 / 2", quote, name, "منذ شهرين", dots).
 * Desktop 608w (photo 461h), tablet 356w (288h), mobile 382w (442h).
 */
@Component({
  selector: 'app-meetup-past-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, StarRatingComponent],
  host: { class: 'block' },
  template: `
    <article class="flex h-full flex-col overflow-hidden rounded-2xl bg-primary-700 text-primary-50 shadow-[0_12px_28px_rgba(37,65,51,0.16)]">
      <div class="relative h-[442px] shrink-0 overflow-hidden md:h-[288px] lg:h-[461px]">
        <a [routerLink]="['/meetups', meetup()._id]" class="block h-full" [attr.aria-label]="title()">
          <img [src]="images()[photo()]" [alt]="'صورة من ' + title()" loading="lazy" class="h-full w-full object-cover" />
        </a>
        @if (count()) {
          <span class="absolute start-4 top-5 rounded-xl bg-page/[.94] px-3 py-1.5 text-[16px] font-bold leading-6 text-primary-600 shadow-[0_4px_12px_rgba(37,65,51,0.15)]">{{ count() }}</span>
        }
        @if (images().length > 1) {
          <div class="absolute bottom-4 end-4 flex items-center gap-1.5 rounded-full bg-ink/55 px-1.5 py-1 text-[12px] font-medium text-page backdrop-blur-sm" dir="ltr">
            <button type="button" class="grid h-6 w-6 place-items-center rounded-full hover:bg-white/20" aria-label="الصورة السابقة" (click)="stepPhoto(-1)">‹</button>
            <span aria-live="polite">{{ photo() + 1 }} / {{ images().length }}</span>
            <button type="button" class="grid h-6 w-6 place-items-center rounded-full hover:bg-white/20" aria-label="الصورة التالية" (click)="stepPhoto(1)">›</button>
          </div>
        }
      </div>
      <div class="px-6 pb-3 pt-5 text-center">
        <h3 class="text-[21.6px] font-bold leading-8"><a [routerLink]="['/meetups', meetup()._id]" class="hover:underline">{{ title() }}</a></h3>
        <p class="pt-1 text-[14.4px] font-bold leading-[22px] opacity-80">{{ date() }}</p>
      </div>
      <div class="mt-auto px-3 pb-4 lg:px-4">
        @if (active(); as r) {
          <figure class="flex min-h-[172px] flex-col rounded-xl border-[0.67px] border-white/[.18] bg-primary-50/10 p-4" dir="ltr">
            <div class="flex items-center justify-between gap-4">
              <app-star-rating [value]="r.rating" [size]="16" onDark [ariaLabel]="'التقييم ' + r.rating + ' من 5'" />
              @if (list().length > 1) { <span class="text-[12px] font-medium leading-[18px] opacity-70">{{ index() + 1 }} / {{ list().length }}</span> }
            </div>
            <blockquote class="line-clamp-2 pt-2.5 text-left text-[14.4px] font-medium leading-6" dir="rtl">“{{ r.comment }}”</blockquote>
            <figcaption class="mt-auto flex items-center justify-between gap-4 pt-2.5">
              <span class="text-left" dir="rtl">
                <span class="block text-[13.12px] font-bold leading-5">{{ name(r) }}</span>
                <span class="block pt-0.5 text-[11.2px] leading-[17px] opacity-70">{{ ago(r.createdAt) }}</span>
              </span>
              @if (list().length > 1) {
                <span class="flex items-center gap-1">
                  @for (x of list(); track x._id; let i = $index) {
                    <button type="button" class="grid h-7 w-7 place-items-center" [attr.aria-label]="'عرض الرأي ' + (i + 1)" [attr.aria-current]="i === index() || null" (click)="index.set(i)">
                      <span class="block h-1.5 rounded-full transition-all" [class]="i === index() ? 'w-3.5 bg-page' : 'w-1.5 bg-primary-50/[.42]'"></span>
                    </button>
                  }
                </span>
              }
            </figcaption>
          </figure>
        } @else {
          <div class="flex min-h-[120px] flex-col items-center justify-center gap-1 rounded-xl border-[0.67px] border-white/[.18] bg-primary-50/10 p-4 text-center">
            @if (meetup().rating_avg) {
              <app-star-rating [value]="meetup().rating_avg ?? 0" [size]="16" onDark />
            }
            <p class="text-[14.4px] font-medium leading-6 opacity-80">لا توجد آراء منشورة لهذا التجمع بعد</p>
          </div>
        }
      </div>
    </article>
  `,
})
export class MeetupPastCardComponent {
  meetup = input.required<Meetup>();
  reviews = input<Review[]>([]);

  index = signal(0);
  photo = signal(0);

  title = computed(() => meetupTitle(this.meetup()));
  date = computed(() => hijriDate(this.meetup().date));
  count = computed(() => {
    const n = this.meetup().number_of_attendees ?? 0;
    return n > 0 ? volunteersLabel(n) : '';
  });
  images = computed(() => {
    const imgs = (this.meetup().attachments ?? []).filter(a => !a.type || a.type === 'image');
    const urls = imgs.map(a => firstImage([a], MEETUP_FALLBACK_IMAGE));
    return urls.length ? urls : [MEETUP_FALLBACK_IMAGE];
  });
  list = computed(() => this.reviews().filter(r => !!r.comment?.trim()));
  active = computed(() => this.list()[Math.min(this.index(), this.list().length - 1)] ?? null);

  stepPhoto(delta: number): void {
    const n = this.images().length;
    this.photo.set((this.photo() + delta + n) % n);
  }
  name(r: Review): string {
    return typeof r.user === 'object' && r.user ? r.user.name : 'متطوع';
  }
  ago(d: string): string {
    return timeAgo(d);
  }
}
