import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meetup } from '../../../../../libs/models/api.models';
import { ArDatePipe, ArNumberPipe, ArTextPipe, FirstImagePipe } from '../../../../../libs/utils/format';

/** Meetup card linking to /meetups/:id. */
@Component({
  selector: 'app-meetup-card',
  standalone: true,
  imports: [RouterLink, FirstImagePipe, ArTextPipe, ArDatePipe, ArNumberPipe],
  template: `
    <article class="h-full flex flex-col bg-white rounded-3xl shadow-lg border border-gray-200 overflow-hidden">
      <a [routerLink]="['/meetups', meetup()._id]" class="block relative">
        <img class="object-cover w-full h-56" [src]="meetup().attachments | firstImage: 'assets/img/m1.jpg'"
          [alt]="meetup().title_ar | ar: meetup().title_en" loading="lazy" />
        @if (isPast()) {
          <span class="absolute top-3 right-3 bg-secondary-50 px-3 py-1 rounded-xl text-primary-700 text-sm font-bold">انتهى</span>
        } @else if (remaining() !== null) {
          <span class="absolute top-3 right-3 bg-secondary-50 px-3 py-1 rounded-xl text-primary-700 text-sm font-bold">
            @if (remaining() === 0) { اكتمل العدد } @else { متبقي {{ remaining() | arNumber }} متطوع }
          </span>
        }
      </a>
      <div class="p-5 flex flex-col flex-1 gap-3 font-tajawal text-primary-800">
        <h3 class="text-xl font-bold text-main-dark text-center">{{ meetup().title_ar | ar: meetup().title_en }}</h3>
        @if (location()) {
          <p class="flex items-center gap-3"><i class="fa-solid fa-location-dot w-5 text-main-dark"></i>{{ location() }}</p>
        }
        <p class="flex items-center gap-3">
          <i class="fa-solid fa-calendar w-5 text-main-dark"></i>
          <span>{{ meetup().date | arDate }} <span class="text-sm text-primary-500">({{ meetup().date | arDate: 'hijri' }})</span></span>
        </p>
        <p class="flex items-center gap-3"><i class="fa-solid fa-clock w-5 text-main-dark"></i>{{ meetup().date | arDate: 'time' }}</p>
        @if (meetup().number_of_needed_attendees) {
          <div>
            <div class="flex justify-between text-sm mb-1">
              <span><i class="fa-solid fa-people-group ms-1"></i> المتطوعون</span>
              <span>{{ (meetup().number_of_attendees ?? 0) | arNumber }} / {{ meetup().number_of_needed_attendees! | arNumber }}</span>
            </div>
            <div class="w-full h-2 rounded-full bg-primary-100 overflow-hidden">
              <div class="h-full bg-primary-600 rounded-full" [style.width.%]="progress()"></div>
            </div>
          </div>
        }
        <a [routerLink]="['/meetups', meetup()._id]"
          class="mt-auto w-full text-white bg-main-dark hover:bg-main-dark/90 transition font-bold rounded-full text-center py-3">
          اعرف أكثر
        </a>
      </div>
    </article>`,
})
export class MeetupCardComponent {
  meetup = input.required<Meetup>();

  isPast = computed(() => new Date(this.meetup().date) < new Date());
  location = computed(() => {
    const m = this.meetup();
    return [m.city_ar || m.city_en, m.location_ar || m.location_en].filter(Boolean).join(' - ');
  });
  remaining = computed(() => {
    const m = this.meetup();
    if (!m.number_of_needed_attendees) return null;
    return Math.max(m.number_of_needed_attendees - (m.number_of_attendees ?? 0), 0);
  });
  progress = computed(() => {
    const m = this.meetup();
    if (!m.number_of_needed_attendees) return 0;
    return Math.min(100, Math.round(((m.number_of_attendees ?? 0) / m.number_of_needed_attendees) * 100));
  });
}
