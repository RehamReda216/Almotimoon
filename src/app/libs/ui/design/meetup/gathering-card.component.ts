import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meetup, Review } from '../../../models/api.models';
import { ar, firstImage } from '../../../utils/format';
import { formatCount, gregorianDate, hijriDay, timeAgo, timeRange } from '../../../utils/arabic-dates';
import { MEETUP_FALLBACK_IMAGE } from '../assets';
import { ButtonComponent } from '../buttons/button.component';
import { StarRatingComponent } from '../display/display.components';
import { IconComponent, IconName } from '../icons/icon.component';

export type GatheringCardVariant = 'home' | 'upcoming' | 'past' | 'organizer';

/**
 * Meetup card in every design variant (typed with the redesign Meetup model).
 *
 *  variant="home"      home "التجمعات القادمة" (518w, r30, image top, centred title, 4 info rows, "انضم للتجمع")
 *  variant="upcoming"  meetups page gathering card (605×433, image side with "متبقي N متطوع", "الاتجاهات" link)
 *  variant="past"      dark green card with image, "30 متطوعًا", date and a review carousel ("1 / 2", stars, quote, name, منذ…)
 *  variant="organizer" kit-meetupcard / org-1 / org-3: white card, info tiles, attendance note and action bar.
 *                      Set [mine]="false" for "Other gathering" cards (no action bar). [compact] stacks the action bar.
 *
 *   <app-gathering-card [meetup]="m" variant="upcoming" (join)="join(m)" [joining]="busy() === m._id" />
 *   <app-gathering-card [meetup]="m" variant="past" [reviews]="reviewsFor(m)" />
 *   <app-gathering-card [meetup]="m" variant="organizer" (attendance)="openSheet(m)" (toggleRegistration)="toggle(m)"
 *                       (complete)="finish(m)" (menu)="openMenu(m, $event)" />
 * Title/image link to /meetups/:id unless [link] is null.
 */
@Component({
  selector: 'app-gathering-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, ButtonComponent, StarRatingComponent],
  host: { class: 'block' },
  template: `
    @switch (variant()) {
      <!-- ─────────────── HOME ─────────────── -->
      @case ('home') {
        <article class="flex h-full flex-col overflow-hidden rounded-[30px] bg-page shadow-card">
          <div class="relative h-[220px] shrink-0 overflow-hidden rounded-[30px] md:h-[286px]">
            <a [routerLink]="link()" class="block h-full w-full" [attr.aria-label]="title()">
              <img [src]="image()" [alt]="title()" loading="lazy" class="h-full w-full object-cover" />
            </a>
            @if (mapsUrl()) {
              <a [href]="mapsUrl()" target="_blank" rel="noopener" class="absolute left-4 top-4 rounded-full transition hover:scale-105"
                [attr.aria-label]="'فتح موقع ' + title() + ' في خرائط جوجل'" title="فتح الموقع في خرائط جوجل">
                <app-icon name="map-badge" [size]="56" />
              </a>
            }
          </div>
          <div class="flex flex-1 flex-col gap-4 px-6 pb-6 pt-5">
            <h3 class="text-center text-[24px] font-bold leading-9 text-primary-700 md:text-[32px] md:leading-[48px]">
              <a [routerLink]="link()" class="hover:underline">{{ title() }}</a>
            </h3>
            <ul class="flex flex-col gap-3 text-[18px] font-medium leading-7 text-primary-700 md:text-[24px] md:leading-9">
              @for (row of homeRows(); track row.icon) {
                <li class="flex items-center gap-2.5"><app-icon [name]="row.icon" [size]="24" class="shrink-0" /><span>{{ row.text }}</span></li>
              }
            </ul>
            <div class="mt-auto pt-2">
              <button appBtn block [loading]="joining()" [disabled]="!canJoin()" (click)="join.emit(meetup())">{{ joinLabel() }}</button>
            </div>
          </div>
        </article>
      }

      <!-- ─────────────── UPCOMING (meetups page) ─────────────── -->
      @case ('upcoming') {
        <article class="flex h-full flex-col overflow-hidden rounded-3xl border-[0.67px] border-primary-700/[.14] bg-page shadow-gathering md:min-h-[433px] md:flex-row">
          <a [routerLink]="link()" class="relative block h-[220px] shrink-0 overflow-hidden md:h-auto md:w-[278px]" [attr.aria-label]="title()">
            <img [src]="image()" [alt]="title()" loading="lazy" class="h-full w-full object-cover" />
            @if (spotsLabel(); as s) {
              <span class="absolute start-4 top-4 rounded-xl bg-page/[.94] px-3 py-1.5 text-label text-primary-700 shadow-badge">{{ s }}</span>
            }
          </a>
          <div class="flex min-w-0 flex-1 flex-col gap-4 p-5 md:p-6">
            <div class="flex items-start justify-between gap-3">
              <h3 class="min-w-0 text-[22px] font-bold leading-[32px] text-primary-700 md:text-[25.6px] md:leading-[35px]">
                <a [routerLink]="link()" class="hover:underline">{{ title() }}</a>
              </h3>
              @if (mapsUrl()) {
                <a [href]="mapsUrl()" target="_blank" rel="noopener"
                  class="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-xl border-[0.67px] border-primary-700/[.22] bg-primary-50 px-3 text-field-label text-primary-700 transition hover:bg-primary-100">
                  <app-icon name="map-pin" [size]="20" /> الاتجاهات
                </a>
              }
            </div>
            <ul class="flex flex-col gap-4 text-paragraph2 text-primary-700">
              @for (row of infoRows(); track row.icon) {
                <li class="flex items-center gap-3"><app-icon [name]="row.icon" [size]="20" class="shrink-0" /><span>{{ row.text }}</span></li>
              }
            </ul>
            <div class="mt-auto pt-2">
              <button appBtn size="lg" block class="!text-[16px]" [loading]="joining()" [disabled]="!canJoin()" (click)="join.emit(meetup())">{{ joinLabel() }}</button>
            </div>
          </div>
        </article>
      }

      <!-- ─────────────── PAST ─────────────── -->
      @case ('past') {
        <article class="flex h-full flex-col overflow-hidden rounded-2xl bg-primary-700 text-primary-50 shadow-past">
          <a [routerLink]="link()" class="relative block h-[300px] shrink-0 overflow-hidden md:h-[461px]" [attr.aria-label]="title()">
            <img [src]="image()" [alt]="title()" loading="lazy" class="h-full w-full object-cover" />
            @if (meetup().number_of_attendees) {
              <span class="absolute left-4 top-4 rounded-xl bg-page/[.94] px-3 py-1.5 text-label text-primary-600 shadow-badge">{{ formatCount(meetup().number_of_attendees ?? 0) }} متطوعًا</span>
            }
          </a>
          <div class="flex flex-1 flex-col gap-4 px-5 pb-5 pt-4">
            <div class="text-center">
              <h3 class="text-[21.6px] font-bold leading-8 text-primary-50"><a [routerLink]="link()" class="hover:underline">{{ title() }}</a></h3>
              <p class="text-[14.4px] font-bold leading-6 opacity-80">{{ pastDate() }}</p>
            </div>
            @if (activeReview(); as r) {
              <figure class="mt-auto rounded-xl border-[0.67px] border-white/[.18] bg-primary-50/10 p-4" dir="ltr">
                <div class="flex items-center justify-between">
                  <app-star-rating [value]="r.rating" [size]="16" onDark />
                  @if (reviewList().length > 1) { <span class="text-[12px] font-medium opacity-70">{{ reviewIndex() + 1 }} / {{ reviewList().length }}</span> }
                </div>
                <blockquote class="pt-2.5 text-start text-[14.4px] font-medium leading-6" dir="rtl">“{{ r.comment }}”</blockquote>
                <figcaption class="flex items-end justify-between gap-2 pt-2.5" dir="rtl">
                  <span>
                    <span class="block text-[13.12px] font-bold leading-5">{{ reviewerName(r) }}</span>
                    <span class="block text-[11.2px] leading-4 opacity-70">{{ timeAgo(r.createdAt) }}</span>
                  </span>
                  @if (reviewList().length > 1) {
                    <span class="flex items-center gap-1.5" dir="ltr">
                      @for (x of reviewList(); track x._id; let i = $index) {
                        <button type="button" class="h-1.5 rounded-full transition-all" [attr.aria-label]="'رأي ' + (i + 1)"
                          [class]="i === reviewIndex() ? 'w-3.5 bg-page' : 'w-1.5 bg-primary-50/[.42]'" (click)="reviewIndex.set(i)"></button>
                      }
                    </span>
                  }
                </figcaption>
              </figure>
            }
          </div>
        </article>
      }

      <!-- ─────────────── ORGANIZER ─────────────── -->
      @default {
        <article class="flex h-full flex-col overflow-hidden rounded-3xl border-[0.67px] border-line-card bg-white shadow-org-card">
          <div class="relative h-[220px] shrink-0 overflow-hidden">
            <a [routerLink]="link()" class="block h-full w-full" [attr.aria-label]="title()">
              <img [src]="image()" [alt]="title()" loading="lazy" class="h-full w-full object-cover" />
            </a>
            @if (mapsUrl()) {
              <a [href]="mapsUrl()" target="_blank" rel="noopener" class="absolute left-6 top-4 rounded-full transition hover:scale-105"
                [attr.aria-label]="'فتح موقع ' + title() + ' في خرائط جوجل'" title="فتح الموقع في خرائط جوجل">
                <app-icon name="map-badge" [size]="56" />
              </a>
            }
            @if (stateBadge(); as b) {
              <span class="pointer-events-none absolute right-4 top-4 rounded-full px-3 py-1 text-[12px] font-bold shadow-badge" [class]="b.cls">{{ b.label }}</span>
            }
          </div>
          <div class="flex flex-1 flex-col px-[22px] pb-3.5 pt-5">
            <h3 class="text-[18px] font-medium leading-7 text-primary-700"><a [routerLink]="link()" class="hover:underline">{{ title() }}</a></h3>
            @if (description()) { <p class="line-clamp-2 pt-1.5 text-[12px] leading-[18px] text-ink">{{ description() }}</p> }

            <div class="grid gap-2.5 pt-3" [class]="compact() ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'">
              @for (t of tiles(); track t.label; let i = $index) {
                @if (!compact() && i === 3) { <div class="col-span-full h-px bg-line"></div> }
                <div class="flex items-center gap-2 rounded-10 bg-primary-50/[.76] px-2.5 py-2">
                  <app-icon [name]="t.icon" [size]="20" class="shrink-0 text-primary-500" />
                  <div class="min-w-0">
                    <p class="truncate text-tiny text-muted">{{ t.label }}</p>
                    <p class="truncate text-tiny font-medium text-ink">{{ t.value }}</p>
                  </div>
                </div>
              }
            </div>

            @if (mine() && meetup().pending_count) {
              <div class="mt-3 flex items-center justify-between gap-2 rounded-[7px] bg-warning-soft px-3 py-2 text-tiny text-warning">
                <span>{{ meetup().pending_count }} {{ meetup().pending_count === 1 ? 'طلب انضمام بانتظار موافقتك' : 'طلبات انضمام بانتظار موافقتك' }}</span>
                <button type="button" class="font-medium underline" (click)="requests.emit(meetup())">مراجعة الطلبات</button>
              </div>
            }
            @if (mine() && attendanceNote(); as note) {
              <div class="mt-3 flex items-center justify-between gap-2 rounded-[7px] px-3 py-2 text-tiny" [class]="note.ok ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger-text'">
                <span>{{ note.text }}</span>
                @if (!note.ok) { <button type="button" class="font-medium underline" (click)="attendance.emit(meetup())">فتح كشف الحضور</button> }
              </div>
            }

            @if (mine() && actionable()) {
              <!-- RTL order (org-1 / org-3 / kit-meetupcard): كشف الحضور on the right, then إغلاق التسجيل, إنهاء التجمع, ⋮ on the left.
                   compact: the three small buttons on top, كشف الحضور full width below. -->
              <div class="mt-3 flex gap-2 rounded-[14px] bg-warning-soft px-2.5 py-[9px]" [class]="compact() ? 'flex-col-reverse' : 'flex-row items-stretch'">
                <button type="button" class="inline-flex h-[42px] items-center justify-center gap-2 rounded-[11px] border-[0.67px] border-primary-700 bg-primary-700 px-3 py-2 text-[9px] font-normal leading-[14px] text-white transition hover:bg-primary-600"
                  [class.flex-1]="!compact()" (click)="attendance.emit(meetup())">
                  <app-icon name="check" [size]="20" /> كشف الحضور
                </button>
                <div class="flex gap-2" [class.flex-1]="compact()">
                  <button type="button" class="h-[42px] whitespace-nowrap rounded-lg border-[0.67px] border-primary-700/[.24] bg-white px-3 py-2 text-[9px] font-normal leading-[14px] text-[#49421D] transition hover:bg-page" [class.flex-1]="compact()"
                    (click)="toggleRegistration.emit(meetup())">{{ meetup().registration_open === false ? 'فتح التسجيل' : 'إغلاق التسجيل' }}</button>
                  <button type="button" class="h-[42px] whitespace-nowrap rounded-lg border-[0.67px] border-primary-700/[.24] bg-white px-3 py-2 text-[9px] font-normal leading-[14px] text-[#49421D] transition hover:bg-page" [class.flex-1]="compact()"
                    (click)="complete.emit(meetup())">إنهاء التجمع</button>
                  <button type="button" class="grid h-[42px] w-10 shrink-0 place-items-center rounded-lg border-[0.67px] border-primary-700/[.24] bg-white text-ink transition hover:bg-page"
                    aria-label="خيارات أخرى" aria-haspopup="menu" (click)="menu.emit({ meetup: meetup(), event: $event })">
                    <app-icon name="ellipsis-vertical" [size]="18" />
                  </button>
                </div>
              </div>
            }
            <ng-content />
          </div>
        </article>
      }
    }
  `,
})
export class GatheringCardComponent {
  meetup = input.required<Meetup>();
  variant = input<GatheringCardVariant>('upcoming');
  /** Organizer variant: show attendance note + action bar (My gathering). */
  mine = input(true, { transform: booleanAttribute });
  /** Organizer variant: narrow layout (2-col tiles, stacked buttons). */
  compact = input(false, { transform: booleanAttribute });
  joining = input(false, { transform: booleanAttribute });
  /** Past variant: published reviews to rotate through. */
  reviews = input<Review[]>([]);
  /** Router link for title/image; null disables. */
  linkTo = input<string | unknown[] | null | undefined>(undefined);

  join = output<Meetup>();
  attendance = output<Meetup>();
  toggleRegistration = output<Meetup>();
  complete = output<Meetup>();
  /** organizer variant: open the join-requests dialog */
  requests = output<Meetup>();
  menu = output<{ meetup: Meetup; event: MouseEvent }>();

  reviewIndex = signal(0);
  protected formatCount = formatCount;
  protected timeAgo = timeAgo;

  link = computed(() => (this.linkTo() === undefined ? ['/meetups', this.meetup()._id] : this.linkTo()) as string | unknown[] | null);
  title = computed(() => ar(this.meetup().title_ar, this.meetup().title_en));
  description = computed(() => ar(this.meetup().description_ar, this.meetup().description_en));
  image = computed(() => firstImage(this.meetup().attachments, MEETUP_FALLBACK_IMAGE));
  place = computed(() => {
    const m = this.meetup();
    const loc = ar(m.location_ar, m.location_en);
    const gov = m.governorate || ar(m.city_ar, m.city_en);
    return [gov, m.meeting_point || loc].filter(Boolean).join(' - ');
  });
  /** google_maps_url, else lat/lng, else a Maps search for the place text (so every card has a map link) */
  mapsUrl = computed(() => {
    const m = this.meetup();
    if (m.google_maps_url) return m.google_maps_url;
    if (m.latitude != null && m.longitude != null) return `https://www.google.com/maps/search/?api=1&query=${m.latitude},${m.longitude}`;
    const place = this.place();
    return place ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place + ' - ' + (ar(m.country_ar, m.country_en) || 'مصر'))}` : '';
  });
  timeText = computed(() => timeRange(this.meetup().date, this.meetup().end_date));
  needText = computed(() => {
    const m = this.meetup();
    if (m.number_of_needed_attendees == null) return 'مفتوح بدون حد أقصى';
    const left = m.remaining_spots ?? Math.max(0, m.number_of_needed_attendees - (m.number_of_attendees ?? 0));
    if (left <= 0) return 'اكتمل العدد';
    if (left === 1) return 'نحتاج متطوعًا واحدًا';
    if (left === 2) return 'نحتاج متطوعَين';
    return `نحتاج ${left} ${left <= 10 ? 'متطوعين' : 'متطوعًا'}`;
  });
  spotsLabel = computed(() => {
    const r = this.meetup().remaining_spots;
    if (r === null || r === undefined) return '';
    return r > 0 ? `متبقي ${r} متطوع` : 'اكتمل العدد';
  });

  homeRows = computed<{ icon: IconName; text: string }[]>(() => [
    { icon: 'globe', text: this.place() },
    { icon: 'calendar', text: hijriDay(this.meetup().date) },
    { icon: 'clock', text: this.timeText() },
    { icon: 'user', text: this.needText() },
  ]);
  infoRows = computed<{ icon: IconName; text: string }[]>(() => [
    { icon: 'info-location', text: this.place() },
    { icon: 'info-calendar', text: hijriDay(this.meetup().date) },
    { icon: 'info-clock', text: this.timeText() },
    { icon: 'info-user', text: this.needText() },
  ]);

  canJoin = computed(() => {
    const m = this.meetup();
    if (m.is_owner) return false;
    if (m.my_registration && m.my_registration.status !== 'rejected') return false;
    if (m.registration_open === false) return false;
    if (m.state && m.state !== 'upcoming') return false;
    return m.remaining_spots === null || m.remaining_spots === undefined || m.remaining_spots > 0;
  });
  joinLabel = computed(() => {
    const m = this.meetup();
    const reg = m.my_registration?.status;
    if (m.is_owner) return 'أنت منظم هذا التجمع';
    if (reg === 'approved') return 'أنت مسجل في هذا التجمع';
    if (reg === 'pending') return 'طلبك قيد المراجعة';
    if (m.state === 'cancelled') return 'تم إلغاء التجمع';
    if (m.state && m.state !== 'upcoming') return 'انتهى التسجيل';
    if (m.registration_open === false) return 'التسجيل مغلق';
    if (m.remaining_spots === 0) return 'اكتمل العدد';
    return 'انضم للتجمع';
  });

  pastDate = computed(() => gregorianDate(this.meetup().date));
  reviewList = computed(() => this.reviews().filter(r => !!r.comment));
  activeReview = computed(() => this.reviewList()[Math.min(this.reviewIndex(), this.reviewList().length - 1)] ?? null);
  reviewerName(r: Review): string {
    return typeof r.user === 'object' && r.user ? r.user.name : 'متطوع';
  }

  tiles = computed<{ icon: IconName; label: string; value: string }[]>(() => {
    const m = this.meetup();
    const d = gregorianDate(m.date);
    const dateTile = { icon: 'calendar-sm' as IconName, label: d, value: this.timeText() };
    const point = { icon: 'location-sm' as IconName, label: 'نقطة التلاقي', value: m.meeting_point || ar(m.location_ar, m.location_en) || '—' };
    const gov = { icon: 'location-sm' as IconName, label: 'المحافظة', value: m.governorate || ar(m.city_ar, m.city_en) || '—' };
    const meals = { icon: 'utensils' as IconName, label: 'الوجبات المستهدفة', value: m.target_meals ? `${formatCount(m.target_meals)} وجبة` : '—' };
    const benef = { icon: 'users' as IconName, label: 'عدد المستفيدين', value: m.beneficiaries_count ? `${formatCount(m.beneficiaries_count)} مستفيد` : '—' };
    const regs = { icon: 'users' as IconName, label: 'المسجلين بالتجمع', value: `${formatCount(m.number_of_attendees ?? 0)} متطوعون` };
    return this.compact() ? [dateTile, point, benef, meals, gov, regs] : [dateTile, point, gov, regs, benef, meals];
  });

  actionable = computed(() => {
    const s = this.meetup().state;
    return !s || s === 'upcoming' || s === 'ongoing';
  });
  attendanceNote = computed<{ ok: boolean; text: string } | null>(() => {
    const m = this.meetup();
    if (m.state !== 'ongoing' && m.state !== 'completed') return null;
    const n = m.number_of_attendees ?? 0;
    return m.attendance_taken
      ? { ok: true, text: `تم تسجيل الحضور: ${n}/${n} حاضرون` }
      : { ok: false, text: 'تنبيه: لم يتم تسجيل الحضور الميداني بعد' };
  });
  stateBadge = computed(() => {
    const s = this.meetup().state;
    if (s === 'cancelled') return { label: 'ملغي', cls: 'bg-danger-soft text-danger' };
    if (s === 'completed') return { label: 'مكتمل', cls: 'bg-success-soft text-success' };
    if (s === 'ongoing') return { label: 'نشط وقائم', cls: 'bg-secondary-600 text-page' };
    return null;
  });
}
