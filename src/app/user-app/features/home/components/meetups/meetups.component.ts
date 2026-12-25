import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meetup } from '../../../../../libs/models/api.models';
import { MeetupsService } from '../../../../../libs/services/api/content.services';
import { EmptyStateComponent, LoaderComponent } from '../../../../../libs/ui/ui.components';
import { SectionComponent } from '../../../../shared/components/section/section.component';
import { MeetupCardComponent } from '../../../meetups/components/meetup-card/meetup-card.component';

@Component({
  selector: 'app-meetups',
  standalone: true,
  imports: [SectionComponent, MeetupCardComponent, RouterLink, LoaderComponent, EmptyStateComponent],
  template: `
    <section class="w-[90%] mx-auto px-4 py-8">
      <app-section text="الفعاليات القادمة"></app-section>
      @if (loading()) {
        <app-loader />
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          @for (m of meetups(); track m._id) {
            <app-meetup-card [meetup]="m" />
          } @empty {
            <div class="md:col-span-2">
              <app-empty-state icon="fa-calendar" text="لا توجد تجمعات قادمة حالياً" />
            </div>
          }
        </div>
        @if (meetups().length) {
          <div class="flex justify-center mt-8">
            <a routerLink="/meetups" class="px-8 py-3 rounded-xl border border-primary-700 text-primary-700 font-bold hover:bg-primary-50 transition">
              كل التجمعات <i class="fas fa-arrow-left ms-1"></i>
            </a>
          </div>
        }
      }
    </section>`,
})
export class MeetupsComponent implements OnInit {
  private meetupsService = inject(MeetupsService);
  meetups = signal<Meetup[]>([]);
  loading = signal(true);

  ngOnInit(): void {
    this.meetupsService.list({ when: 'upcoming', per_page: 2 }).subscribe({
      next: res => { this.meetups.set(res.items); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }
}
