import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, inject, input, output, signal } from '@angular/core';
import { Meetup } from '../../../../libs/models/api.models';
import { IconComponent, hijriDay, timeRange } from '../../../../libs/ui/design';
import { meetupOwner, meetupPlace, meetupTitle, whatsappNumber } from '../profile.utils';

/** "التجمع القادم" EventCard (vol-1 / vol-2, tablet and mobile layouts). */
@Component({
  selector: 'app-upcoming-meetup-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  host: { class: 'block' },
  template: `
    @let m = meetup();
    <article class="overflow-hidden rounded-[28px] border-[0.67px] border-primary-700/[.14] bg-[#FFFDF7] md:rounded-[40px]">
      <!-- header -->
      <header class="flex items-center justify-between gap-[18px] bg-[linear-gradient(120deg,#245A42_0%,#4A8D6B_100%)] px-4 py-[22px] md:px-[22px] lg:px-7">
        <div class="flex min-w-0 items-center gap-3 md:gap-[18px]">
          <app-icon name="calendar" [size]="48" [stroke]="2.2" class="shrink-0 text-primary-50 max-md:!w-9" />
          <div class="min-w-0">
            <h3 class="line-clamp-2 text-[16px] font-bold leading-6 text-white md:text-[20px] md:leading-[30px]">{{ title() }}</h3>
            @if (place()) { <p class="line-clamp-1 text-[11px] font-medium leading-5 text-white md:text-[15px] md:leading-6">{{ place() }}</p> }
          </div>
        </div>
        <div class="flex shrink-0 flex-col items-end gap-1.5">
          <span class="rounded-xl bg-page px-2.5 py-0.5 text-[10px] font-bold leading-[21px] text-primary-700/90 md:text-[14px]">{{ spotsLabel() }}</span>
          @if (m.my_registration?.status === 'pending') {
            <span class="rounded-xl bg-secondary-100 px-2.5 py-0.5 text-[10px] font-bold leading-[21px] text-secondary-800 md:text-[13px]">بانتظار موافقة المنظم</span>
          }
        </div>
      </header>

      <!-- body -->
      <div class="flex flex-col gap-4 px-3.5 py-[22px] md:flex-row-reverse md:items-center md:justify-end md:gap-6 md:px-[22px] lg:gap-[42px] lg:px-7">
        <img [src]="illustration()" alt="" class="mx-auto h-[150px] w-[150px] object-contain md:mx-0 md:h-[120px] md:w-[110px] md:shrink lg:h-[227px] lg:w-[258px] lg:shrink-0" />

        <div class="flex min-w-0 flex-1 flex-col gap-[15px] lg:max-w-[434px]">
          <!-- info tile -->
          <dl class="grid grid-cols-3 gap-x-3 gap-y-3 rounded-[14px] bg-primary-50 p-3.5 md:grid-cols-2 md:p-3 lg:flex lg:gap-10 lg:self-start lg:p-4">
            <div class="flex flex-col gap-[5px] md:col-span-2 lg:col-span-1">
              <dt class="text-[10px] font-medium leading-5 text-[#6E8178] md:text-[13px]">نقطة اللقاء</dt>
              <dd class="[overflow-wrap:anywhere] text-[11px] font-bold leading-[18px] text-ink md:text-[14px] md:leading-[21px]">{{ meetingPoint() }}</dd>
            </div>
            <div class="flex flex-col gap-[5px]">
              <dt class="text-[10px] font-medium leading-5 text-[#6E8178] md:text-[13px]">قائد التجمع</dt>
              <dd class="[overflow-wrap:anywhere] text-[11px] font-bold leading-[18px] text-ink md:text-[14px] md:leading-[21px] lg:whitespace-nowrap">{{ owner()?.name || '—' }}</dd>
            </div>
            <div class="flex flex-col gap-[5px]">
              <dt class="text-[10px] font-medium leading-5 text-[#6E8178] md:text-[13px]">مهمتك</dt>
              <dd class="[overflow-wrap:anywhere] text-[11px] font-bold leading-[18px] text-ink md:text-[14px] md:leading-[21px] lg:whitespace-nowrap">{{ m.my_registration?.task || 'تُحدد قريبًا' }}</dd>
            </div>
          </dl>

          <!-- time + date -->
          <div class="flex flex-wrap items-center justify-between gap-x-[22px] gap-y-3 md:flex-col md:items-end lg:flex-row lg:justify-end lg:py-4">
            <span class="flex items-center gap-[7px] text-[11px] font-medium leading-6 text-[#61766B] md:text-[16px]">
              <app-icon name="clock" [size]="22" class="max-md:!w-4" />{{ time() }}
            </span>
            <span class="flex items-center gap-[7px] text-[11px] font-medium leading-6 text-[#61766B] md:text-[16px]">
              <app-icon name="calendar" [size]="22" class="max-md:!w-4" />{{ day() }}
            </span>
          </div>

          <!-- actions -->
          <div class="grid grid-cols-[1fr_1.4fr_1fr] gap-2 md:flex md:flex-wrap md:justify-start lg:flex-nowrap">
            <a [attr.href]="mapUrl()" target="_blank" rel="noopener" [attr.aria-disabled]="!mapUrl() || null"
              class="grid h-[38px] place-items-center rounded-xl lg:rounded-[32px] bg-primary-700 px-2 text-[11px] font-bold text-white transition hover:bg-primary-800 md:h-10 md:px-[18px] md:text-[12px] lg:h-[55px] lg:text-[16px]"
              [class.pointer-events-none]="!mapUrl()" [class.opacity-50]="!mapUrl()">فتح الموقع</a>

            <div class="relative">
              <button type="button" (click)="toggleContact()" [disabled]="!phone()" [attr.aria-expanded]="contactOpen()" aria-haspopup="menu"
                [attr.title]="phone() ? null : 'لا يوجد رقم للمشرف'"
                class="grid h-[38px] w-full place-items-center rounded-xl lg:rounded-[32px] border-[0.67px] border-primary-700 bg-white px-2 text-[11px] font-bold text-primary-700 transition hover:bg-primary-50 disabled:opacity-50 md:h-10 md:px-[18px] md:text-[12px] lg:h-[55px] lg:text-[16px]">
                التواصل مع المشرف
              </button>
              @if (contactOpen() && phone()) {
                <div role="menu" class="absolute start-0 top-full z-20 mt-2 w-44 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-dropdown">
                  <a role="menuitem" [href]="'tel:' + phone()" class="flex items-center gap-2 px-4 py-2.5 text-[14px] font-medium text-ink hover:bg-primary-50" (click)="contactOpen.set(false)">
                    <app-icon name="phone" [size]="18" class="text-primary-600" /> اتصال
                  </a>
                  <a role="menuitem" [href]="'https://wa.me/' + waNumber()" target="_blank" rel="noopener" class="flex items-center gap-2 px-4 py-2.5 text-[14px] font-medium text-ink hover:bg-primary-50" (click)="contactOpen.set(false)">
                    <img src="assets/design/profile/whatsapp-badge.svg" alt="" class="-m-1 h-[26px] w-[26px]" /> واتساب
                  </a>
                </div>
              }
            </div>

            <button type="button" (click)="cancel.emit(m)" [disabled]="busy()"
              class="grid h-[38px] place-items-center rounded-xl lg:rounded-[37px] border-[0.67px] border-[#D9A49E] bg-[#FFF9F7] px-2 text-[11px] font-bold text-[#8C352D] transition hover:bg-[#FBEDE9] disabled:opacity-50 md:h-10 md:px-[18px] md:text-[12px] lg:h-[55px] lg:text-[16px]">
              إلغاء الحجز
            </button>
          </div>
        </div>
      </div>
    </article>
  `,
})
export class UpcomingMeetupCardComponent {
  private host = inject(ElementRef<HTMLElement>);
  meetup = input.required<Meetup>();
  /** 0-based position: the illustration alternates like the design. */
  index = input(0);
  busy = input(false);
  cancel = output<Meetup>();

  contactOpen = signal(false);

  title = computed(() => meetupTitle(this.meetup()));
  place = computed(() => meetupPlace(this.meetup()));
  owner = computed(() => meetupOwner(this.meetup()));
  phone = computed(() => this.owner()?.phone_number?.trim() || '');
  waNumber = computed(() => whatsappNumber(this.phone()));
  meetingPoint = computed(() => this.meetup().meeting_point || this.meetup().location_ar || this.meetup().location_en || '—');
  day = computed(() => hijriDay(this.meetup().date));
  time = computed(() => timeRange(this.meetup().date, this.meetup().end_date));
  illustration = computed(() => (this.index() % 2 ? 'assets/design/profile/hearts-hands.png' : 'assets/design/profile/heart-box.png'));
  spotsLabel = computed(() => {
    const m = this.meetup();
    if (m.remaining_spots !== null && m.remaining_spots !== undefined) return `متبقي ${m.remaining_spots} متطوع`;
    return `عدد الحاضرين ${m.number_of_attendees ?? 0}`;
  });
  mapUrl = computed(() => {
    const m = this.meetup();
    if (m.google_maps_url) return m.google_maps_url;
    if (m.latitude != null && m.longitude != null) return `https://www.google.com/maps?q=${m.latitude},${m.longitude}`;
    return null;
  });

  toggleContact(): void {
    this.contactOpen.update(v => !v);
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void {
    if (this.contactOpen() && !this.host.nativeElement.contains(e.target as Node)) this.contactOpen.set(false);
  }

  @HostListener('keydown.escape')
  onEsc(): void {
    this.contactOpen.set(false);
  }
}
