import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meetup } from '../../../../../libs/models/api.models';
import { ButtonComponent, IconComponent, IconName, MEETUP_FALLBACK_IMAGE, hijriDay, timeRange } from '../../../../../libs/ui/design';
import { firstImage } from '../../../../../libs/utils/format';
import { meetupAction, meetupGovernorate, meetupMapsUrl, meetupPlace, meetupTitle, needText, spotsLabel } from '../../shared/meetup-helpers';

/**
 * Meetups page "GatheringCard" (Figma meetups / -tablet / -mobile), with the join states of meetups-reg1/reg2
 * (spinner while joining) plus registered / pending (leave with a reason), full, closed, cancelled, ongoing.
 * Desktop 605×433 and tablet 608×433: image on the start side (278w); mobile 346w: image on top (227h).
 */
@Component({
  selector: 'app-meetup-upcoming-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, ButtonComponent],
  host: { class: 'block' },
  template: `
    <article class="flex h-full flex-col overflow-hidden rounded-3xl border-[0.67px] border-primary-700/[.14] bg-page shadow-[inset_0_3px_3px_rgba(55,98,77,0.08),0_10px_24px_rgba(55,98,77,0.14)] md:min-h-[433px] md:flex-row">
      <a [routerLink]="['/meetups', meetup()._id]" class="relative block h-[227px] shrink-0 overflow-hidden md:h-auto md:w-[279px] lg:w-[278px]" [attr.aria-label]="title()">
        <img [src]="image()" [alt]="title()" loading="lazy" class="absolute inset-0 h-full w-full object-cover" />
        @if (spots(); as s) {
          <span class="absolute start-4 top-4 rounded-xl bg-page/[.94] px-3 py-1.5 text-[16px] font-bold leading-6 text-primary-700 shadow-[0_4px_12px_rgba(37,65,51,0.15)]">{{ s }}</span>
        }
      </a>
      <div class="flex min-w-0 flex-1 flex-col justify-between gap-5 p-5 md:p-6">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            @if (governorate()) { <p class="text-[14px] font-medium leading-[21px] text-primary-600 lg:hidden">{{ governorate() }}</p> }
            <h3 class="pt-1 text-[20px] font-bold leading-[27px] text-primary-700 lg:text-[25.6px] lg:leading-[35px]">
              <a [routerLink]="['/meetups', meetup()._id]" class="hover:underline">{{ title() }}</a>
            </h3>
          </div>
          @if (mapsUrl()) {
            <a [href]="mapsUrl()" target="_blank" rel="noopener" [attr.aria-label]="'فتح اتجاهات ' + place() + ' في خرائط جوجل'"
              class="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl border-[0.67px] border-primary-700/[.22] bg-primary-50 text-primary-700 transition hover:bg-primary-100 max-md:w-12 md:px-3">
              <app-icon name="map-pin" [size]="20" />
              <span class="text-[12.8px] font-bold leading-[19px] max-md:sr-only">الاتجاهات</span>
            </a>
          }
        </div>
        <ul class="flex flex-col gap-4 text-[16px] font-medium leading-[22px] text-primary-700">
          @for (row of rows(); track row.icon) {
            <li class="flex items-center gap-3"><app-icon [name]="row.icon" [size]="20" class="shrink-0" /><span>{{ row.text }}</span></li>
          }
        </ul>
        <div class="flex flex-col gap-2">
          @switch (action().kind) {
            @case ('join') {
              @if (hint()) { <p class="text-center text-[12.8px] font-medium leading-5 text-primary-500">{{ hint() }}</p> }
              <button appBtn block class="!text-[16px]" [loading]="busy()" (click)="join.emit(meetup())">{{ action().label }}</button>
            }
            @case ('leave') {
              <p class="flex items-center justify-center gap-1.5 rounded-10 py-2 text-[14px] font-bold leading-5" [class]="toneClass()">
                <app-icon [name]="statusTone() === 'success' ? 'check-sm' : 'clock'" [size]="16" /> {{ status() }}
              </p>
              <button appBtn="danger-outline" block class="!text-[16px]" [loading]="busy()" (click)="leave.emit(meetup())">{{ action().label }}</button>
            }
            @case ('status') {
              <p class="flex items-center justify-center gap-1.5 rounded-10 py-2 text-[14px] font-bold leading-5" [class]="toneClass()">
                <app-icon name="check-sm" [size]="16" /> {{ status() }}
              </p>
              <button appBtn block class="!text-[16px]" disabled>{{ action().label }}</button>
            }
            @default {
              <button appBtn block class="!text-[16px]" disabled>{{ action().label }}</button>
            }
          }
        </div>
      </div>
    </article>
  `,
})
export class MeetupUpcomingCardComponent {
  meetup = input.required<Meetup>();
  busy = input(false, { transform: booleanAttribute });
  kitchen = input(false, { transform: booleanAttribute });
  /** viewer role: only normal volunteers see the approval hint */
  role = input<string | null>(null);
  join = output<Meetup>();
  leave = output<Meetup>();

  title = computed(() => meetupTitle(this.meetup()));
  image = computed(() => firstImage(this.meetup().attachments, MEETUP_FALLBACK_IMAGE));
  place = computed(() => meetupPlace(this.meetup()));
  governorate = computed(() => meetupGovernorate(this.meetup()));
  mapsUrl = computed(() => meetupMapsUrl(this.meetup()));
  spots = computed(() => spotsLabel(this.meetup()));
  rows = computed<{ icon: IconName; text: string }[]>(() => {
    const m = this.meetup();
    return [
      { icon: 'info-location', text: this.place() },
      { icon: 'info-calendar', text: hijriDay(m.date) },
      { icon: 'info-clock', text: timeRange(m.date, m.end_date) },
      { icon: 'info-user', text: needText(m) },
    ];
  });
  action = computed(() => meetupAction(this.meetup(), { kitchen: this.kitchen(), role: this.role() }));
  hint = computed(() => { const a = this.action(); return a.kind === 'join' ? a.hint ?? '' : ''; });
  status = computed(() => { const a = this.action(); return a.kind === 'leave' || a.kind === 'status' ? a.status : ''; });
  statusTone = computed(() => { const a = this.action(); return a.kind === 'leave' || a.kind === 'status' ? a.tone : 'success'; });
  toneClass = computed(() => (this.statusTone() === 'success' ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning'));
}
