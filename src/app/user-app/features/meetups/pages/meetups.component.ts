import { Component, ElementRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { Meetup, Review } from '../../../../libs/models/api.models';
import { MeetupsService, MetadataService } from '../../../../libs/services/api/content.services';
import { SessionService } from '../../../../libs/services/session.service';
import {
  ButtonComponent, DsEmptyStateComponent, IconComponent, SectionHeadingComponent, SelectFieldComponent, SelectOption, SkeletonComponent,
} from '../../../../libs/ui/design';
import { LeaveMeetupDialogComponent } from '../components/leave-dialog/leave-dialog.component';
import { MeetupPastCardComponent } from '../components/past-card/past-card.component';
import { MeetupUpcomingCardComponent } from '../components/upcoming-card/upcoming-card.component';
import { MeetupRegistrationService } from '../shared/meetup-registration.service';

const PAST_PAGE = 4;

/** /meetups (Figma meetups, meetups-tablet, meetups-mobile, meetups-reg1/reg2). */
@Component({
  selector: 'app-meetups-page',
  standalone: true,
  imports: [
    FormsModule, ButtonComponent, IconComponent, SectionHeadingComponent, SelectFieldComponent, SkeletonComponent, DsEmptyStateComponent,
    MeetupUpcomingCardComponent, MeetupPastCardComponent, LeaveMeetupDialogComponent,
  ],
  templateUrl: './meetups.component.html',
  styleUrl: './meetups.component.css',
})
export class MeetupsPageComponent implements OnInit {
  private meetupsApi = inject(MeetupsService);
  private metadata = inject(MetadataService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  session = inject(SessionService);
  reg = inject(MeetupRegistrationService);

  private track = viewChild<ElementRef<HTMLElement>>('track');

  governorate = signal('');
  govOptions = signal<SelectOption[]>([{ value: '', label: 'جميع المحافظات' }]);

  upcoming = signal<Meetup[]>([]);
  upcomingLoading = signal(true);
  upcomingError = signal(false);
  slide = signal(0);
  atEnd = signal(true);

  past = signal<Meetup[]>([]);
  pastLoading = signal(true);
  pastError = signal(false);
  pastPage = signal(1);
  pastHasMore = signal(false);
  pastMoreLoading = signal(false);
  reviews = signal<Partial<Record<string, Review[]>>>({});

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;
    this.governorate.set(q.get('governorate') ?? '');
    this.metadata.governorates().subscribe({
      next: govs => this.govOptions.set([{ value: '', label: 'جميع المحافظات' }, ...govs.map(g => ({ value: g.ar, label: g.ar }))]),
      error: () => {},
    });
    this.loadUpcoming();
    this.loadPast(1);

    // back from login: resume the join the guest asked for
    const joinId = q.get('join');
    if (joinId) {
      this.clearQueryParam('join');
      if (this.session.isLoggedIn()) {
        this.meetupsApi.get(joinId).subscribe({
          next: m => {
            if (!m.my_registration) void this.join(m);
          },
          error: () => {},
        });
      }
    }
  }

  // ── upcoming ──
  setGovernorate(value: string | null): void {
    const v = value ?? '';
    if (v === this.governorate()) return;
    this.governorate.set(v);
    this.router.navigate([], { relativeTo: this.route, queryParams: { governorate: v || null }, queryParamsHandling: 'merge', replaceUrl: true });
    this.loadUpcoming();
  }

  loadUpcoming(): void {
    this.upcomingLoading.set(true);
    this.upcomingError.set(false);
    this.meetupsApi
      .list({ state: 'upcoming,ongoing', sort: 'date_asc', limit: 24, governorate: this.governorate() || undefined })
      .subscribe({
        next: res => {
          this.upcoming.set(res.items);
          this.upcomingLoading.set(false);
          this.slide.set(0);
          setTimeout(() => {
            this.track()?.nativeElement.scrollTo({ left: 0 });
            this.onTrackScroll();
          });
        },
        error: () => {
          this.upcomingLoading.set(false);
          this.upcomingError.set(true);
        },
      });
  }

  async join(m: Meetup): Promise<void> {
    const updated = await this.reg.join(m, '/meetups');
    if (updated) this.replace(updated);
  }

  async leave(m: Meetup): Promise<void> {
    const updated = await this.reg.requestLeave(m);
    if (updated) this.replace(updated);
  }

  private replace(updated: Meetup): void {
    this.upcoming.update(list => list.map(x => (x._id === updated._id ? { ...x, ...updated } : x)));
  }

  // ── carousel (the track is LTR like the frames: first card on the left, "next" on the right) ──
  onTrackScroll(): void {
    const el = this.track()?.nativeElement;
    if (!el) return;
    const items = Array.from(el.children) as HTMLElement[];
    if (!items.length) {
      this.atEnd.set(true);
      return;
    }
    const edge = el.getBoundingClientRect().left;
    let best = 0;
    let bestDist = Infinity;
    items.forEach((c, i) => {
      const d = Math.abs(c.getBoundingClientRect().left - edge);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    this.atEnd.set(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
    this.slide.set(best);
  }

  go(delta: number): void {
    const count = this.track()?.nativeElement.children.length ?? 0;
    this.goTo(Math.min(Math.max(this.slide() + delta, 0), count - 1));
  }

  goTo(i: number): void {
    const el = this.track()?.nativeElement;
    const item = el?.children[i] as HTMLElement | undefined;
    if (!el || !item) return;
    const offset = item.getBoundingClientRect().left - el.getBoundingClientRect().left - 3;
    el.scrollBy({ left: offset, behavior: 'smooth' });
  }

  // ── past ──
  loadPast(page: number): void {
    if (page === 1) {
      this.pastLoading.set(true);
      this.pastError.set(false);
    } else {
      this.pastMoreLoading.set(true);
    }
    this.meetupsApi.list({ state: 'completed', limit: PAST_PAGE, page }).subscribe({
      next: res => {
        this.past.update(list => (page === 1 ? res.items : [...list, ...res.items]));
        this.pastPage.set(page);
        this.pastHasMore.set(!!res.pagination?.has_next_page);
        this.pastLoading.set(false);
        this.pastMoreLoading.set(false);
        this.loadReviews(res.items);
      },
      error: () => {
        this.pastLoading.set(false);
        this.pastMoreLoading.set(false);
        if (page === 1) this.pastError.set(true);
      },
    });
  }

  private loadReviews(items: Meetup[]): void {
    const withReviews = items.filter(m => (m.reviews_count ?? 1) > 0);
    if (!withReviews.length) return;
    forkJoin(
      withReviews.map(m =>
        this.meetupsApi.reviews(m._id, { limit: 5 }).pipe(
          map(res => [m._id, res.items] as [string, Review[]]),
          catchError(() => of([m._id, []] as [string, Review[]])),
        ),
      ),
    ).subscribe(pairs => this.reviews.update(r => ({ ...r, ...Object.fromEntries(pairs) })));
  }

  private clearQueryParam(name: string): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: { [name]: null }, queryParamsHandling: 'merge', replaceUrl: true });
  }
}
