import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Blog, Meetup, User } from '../../../../libs/models/api.models';
import { AuthService } from '../../../../libs/services/api/auth.service';
import { SettingsService } from '../../../../libs/services/api/community.services';
import { BlogsService, MeetupsService } from '../../../../libs/services/api/content.services';
import { SessionService } from '../../../../libs/services/session.service';
import { NotifyService, SkeletonComponent, StatsCardComponent, formatCount, gregorianDate } from '../../../../libs/ui/design';
import {
  CancelBookingDialogComponent, FeedbackDialogComponent, RateMeetupDialogComponent, VolunteerGuideDialogComponent,
} from '../components/profile-dialogs';
import { ProfileHeroComponent } from '../components/profile-hero.component';
import { ProfileOrdersComponent } from '../components/profile-orders.component';
import { PastMeetupCardComponent, SkillsTrackComponent, SupportCardComponent } from '../components/profile-widgets';
import { UpcomingMeetupCardComponent } from '../components/upcoming-meetup-card.component';
import { profileCompletion } from '../profile.utils';

/** /profile — the volunteer profile (vol-1 / vol-2 / vol-empty, tablet and mobile). */
@Component({
  selector: 'app-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink, SkeletonComponent, StatsCardComponent,
    ProfileHeroComponent, UpcomingMeetupCardComponent, PastMeetupCardComponent, SkillsTrackComponent, SupportCardComponent, ProfileOrdersComponent,
    VolunteerGuideDialogComponent, FeedbackDialogComponent, RateMeetupDialogComponent, CancelBookingDialogComponent,
  ],
  templateUrl: './profile.component.html',
})
export class ProfileComponent implements OnInit {
  private session = inject(SessionService);
  private auth = inject(AuthService);
  private meetupsApi = inject(MeetupsService);
  private blogsApi = inject(BlogsService);
  private settings = inject(SettingsService);
  private notify = inject(NotifyService);

  readonly count = formatCount;
  readonly date = gregorianDate;

  // ── profile + stats ──
  profile = signal<User | null>(null);
  profileError = signal(false);
  user = computed(() => this.profile() ?? this.session.user());
  stats = computed(() => this.profile()?.stats ?? null);
  completion = computed(() => profileCompletion(this.user()));
  isAdmin = computed(() => this.session.hasRole('admin'));
  isWriter = computed(() => this.session.hasRole('contentCreator', 'admin'));

  // ── meetups ──
  upcoming = signal<Meetup[]>([]);
  past = signal<Meetup[]>([]);
  meetupsLoading = signal(true);
  meetupsError = signal(false);
  showAllPast = signal(false);
  visiblePast = computed(() => (this.showAllPast() ? this.past() : this.past().slice(0, 2)));

  // ── settings ──
  whatsappUrl = signal<string | null>(null);

  // ── writers ──
  blogs = signal<Blog[]>([]);

  // ── dialogs ──
  guideOpen = signal(false);
  suggestionOpen = signal(false);
  complaintOpen = signal(false);
  rateOpen = signal(false);
  rateTarget = signal<Meetup | null>(null);
  cancelOpen = signal(false);
  cancelTarget = signal<Meetup | null>(null);
  leaving = signal(false);

  ngOnInit(): void {
    this.loadProfile();
    this.loadMeetups();
    this.settings.public().subscribe({ next: s => this.whatsappUrl.set(s?.whatsapp_url || null), error: () => undefined });
    if (this.isWriter()) {
      this.blogsApi.mine({ page: 1, per_page: 4 }).subscribe({ next: res => this.blogs.set(res.items), error: () => undefined });
    }
  }

  loadProfile(): void {
    this.profileError.set(false);
    this.auth.loadProfile().subscribe({
      next: u => this.profile.set(u),
      error: () => this.profileError.set(true),
    });
  }

  loadMeetups(): void {
    this.meetupsLoading.set(true);
    this.meetupsError.set(false);
    this.meetupsApi
      .myMeetups()
      .pipe(finalize(() => this.meetupsLoading.set(false)))
      .subscribe({
        next: res => {
          this.upcoming.set(res.upcoming ?? []);
          this.past.set(res.past ?? []);
        },
        error: () => this.meetupsError.set(true),
      });
  }

  // ── cancel booking (vol-apology) ──
  askCancel(m: Meetup): void {
    this.cancelTarget.set(m);
    this.cancelOpen.set(true);
  }

  confirmCancel(reason: string): void {
    const m = this.cancelTarget();
    if (!m || this.leaving()) return;
    this.leaving.set(true);
    this.meetupsApi
      .leave(m._id, reason || undefined)
      .pipe(finalize(() => this.leaving.set(false)))
      .subscribe({
        next: () => {
          this.upcoming.update(list => list.filter(x => x._id !== m._id));
          this.cancelOpen.set(false);
          this.cancelTarget.set(null);
          this.notify.success('تم إلغاء حجزك، نتمنى نشوفك في تجمع قريب');
          this.loadProfile();
        },
        error: err => this.notify.error(err),
      });
  }

  // ── rate (vol-modal-d) ──
  askRate(m: Meetup): void {
    this.rateTarget.set(m);
    this.rateOpen.set(true);
  }

  onRated(e: { meetupId: string; rating: number; comment: string }): void {
    this.past.update(list =>
      list.map(m =>
        m._id === e.meetupId
          ? { ...m, my_review: { _id: '', rating: e.rating, comment: e.comment, status: 'pending', createdAt: new Date().toISOString() } }
          : m,
      ),
    );
  }

  blogTitle(b: Blog): string {
    return b.title_ar || b.title_en || '';
  }
}
