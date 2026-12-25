import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meetup } from '../../../../../libs/models/api.models';
import { MeetupsService } from '../../../../../libs/services/api/content.services';
import { ArDatePipe, ArNumberPipe, ArTextPipe, FirstImagePipe } from '../../../../../libs/utils/format';
import { SectionTitleComponent } from '../../../../shared/components/section-title/section-title.component';

/** Gallery of the latest past meetups (hidden when there are none). */
@Component({
  selector: 'app-last-meetups',
  standalone: true,
  imports: [SectionTitleComponent, RouterLink, FirstImagePipe, ArTextPipe, ArDatePipe, ArNumberPipe],
  template: `
    @if (meetups().length) {
      <section class="py-5 px-8">
        <app-section-title></app-section-title>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          @for (m of meetups(); track m._id) {
            <a [routerLink]="['/meetups', m._id]" class="bg-primary-700 rounded-[30px] p-3 flex flex-col gap-3 hover:bg-primary-800 transition">
              <div class="relative">
                <img class="w-full h-56 md:h-72 object-cover rounded-[22px]" [src]="m.attachments | firstImage: 'assets/meetups/last meetups/9a9768d6b994d61c9b29eb613d86a63a68acbd70.jpg'" alt="" loading="lazy" />
                @if (m.number_of_attendees) {
                  <span class="absolute top-[10px] right-[10px] bg-secondary-50 px-2 py-1 rounded-[12px] text-primary-700 text-sm font-semibold">
                    {{ m.number_of_attendees | arNumber }} متطوع
                  </span>
                }
              </div>
              <div class="text-secondary-50 text-center">
                <p class="font-bold line-clamp-1">{{ m.title_ar | ar: m.title_en }}</p>
                <span class="text-[12px]">{{ m.date | arDate: 'hijri' }}</span>
              </div>
            </a>
          }
        </div>
      </section>
    }`,
})
export class LastMeetupsComponent implements OnInit {
  private meetupsService = inject(MeetupsService);
  meetups = signal<Meetup[]>([]);

  ngOnInit(): void {
    this.meetupsService.list({ when: 'past', per_page: 4 }).subscribe({
      next: res => this.meetups.set(res.items),
      error: () => this.meetups.set([]),
    });
  }
}
