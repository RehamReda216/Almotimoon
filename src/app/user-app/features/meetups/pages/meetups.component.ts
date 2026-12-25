import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Meetup, Pagination } from '../../../../libs/models/api.models';
import { MeetupsService } from '../../../../libs/services/api/content.services';
import { SessionService } from '../../../../libs/services/session.service';
import { NotifyService } from '../../../../libs/ui/notify.service';
import { EmptyStateComponent, LoaderComponent, PaginationComponent } from '../../../../libs/ui/ui.components';
import { LastMeetupsComponent } from '../components/last-meetups/last-meetups.component';
import { MeetupCardComponent } from '../components/meetup-card/meetup-card.component';
import { MeetupsHeroComponent } from '../components/meetups-hero/meetups-hero.component';

type Tab = 'upcoming' | 'past';

@Component({
  selector: 'app-meetups-page',
  standalone: true,
  imports: [MeetupsHeroComponent, MeetupCardComponent, LastMeetupsComponent, LoaderComponent, EmptyStateComponent, PaginationComponent],
  templateUrl: './meetups.component.html',
  styleUrl: './meetups.component.css',
})
export class MeetupsPageComponent implements OnInit {
  private meetupsService = inject(MeetupsService);
  private notify = inject(NotifyService);
  session = inject(SessionService);

  tab = signal<Tab>('upcoming');
  meetups = signal<Meetup[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);

  organizeLink = computed(() => {
    if (this.session.hasRole('campaignOwner', 'admin')) return '/organizer/meetups/new';
    return this.session.isLoggedIn() ? '/profile' : '/auth/register';
  });
  organizeText = computed(() =>
    this.session.hasRole('campaignOwner', 'admin')
      ? 'هل لديك فكرة لتجمع مجتمعي؟ أنشئ تجمعاً جديداً وادعُ المتطوعين للمشاركة'
      : 'هل لديك فكرة لتجمع مجتمعي؟ يمكن لمنظمي الحملات المعتمدين إنشاء التجمعات — تواصل مع إدارة المنصة لتصبح منظماً',
  );

  ngOnInit(): void {
    this.load(1);
  }

  setTab(tab: Tab): void {
    if (this.tab() === tab) return;
    this.tab.set(tab);
    this.load(1);
  }

  load(page: number): void {
    this.loading.set(true);
    this.meetupsService.list({ when: this.tab(), page, per_page: 8 }).subscribe({
      next: res => {
        this.meetups.set(res.items);
        this.pagination.set(res.pagination);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.notify.error(err);
      },
    });
  }

  changePage(page: number): void {
    this.load(page);
    document.getElementById('meetups-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
