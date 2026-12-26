import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MediaRef, Meetup, Review } from '../../../../../libs/models/api.models';
import { MeetupsService } from '../../../../../libs/services/api/content.services';
import { SessionService } from '../../../../../libs/services/session.service';
import {
  AvatarComponent, ButtonComponent, DsEmptyStateComponent, IconComponent, IconName, MEETUP_FALLBACK_IMAGE, NotifyService,
  ProgressBarComponent, SectionHeadingComponent, SkeletonComponent, StarRatingComponent, StatusPillComponent, TextareaFieldComponent,
  formatCount, gregorianDate, hijriDay, timeAgo, timeRange,
} from '../../../../../libs/ui/design';
import { mediaUrl } from '../../../../../libs/utils/format';
import { LeaveMeetupDialogComponent } from '../../components/leave-dialog/leave-dialog.component';
import {
  meetupAction, meetupErrorMessage, meetupGovernorate, meetupMapsUrl, meetupPlace, meetupTitle, needText, spotsLabel,
} from '../../shared/meetup-helpers';
import { MeetupRegistrationService } from '../../shared/meetup-registration.service';

type Row = { icon: IconName; label: string; text: string };

/** /meetups/:id — restyled with the UI kit to match the meetups page cards (no Figma frame). */
@Component({
  selector: 'app-meetup-details',
  standalone: true,
  imports: [
    RouterLink, FormsModule, IconComponent, ButtonComponent, AvatarComponent, StatusPillComponent, StarRatingComponent, ProgressBarComponent,
    SectionHeadingComponent, SkeletonComponent, DsEmptyStateComponent, TextareaFieldComponent, LeaveMeetupDialogComponent,
  ],
  templateUrl: './meetup-details.component.html',
})
export class MeetupDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private meetupsApi = inject(MeetupsService);
  private notify = inject(NotifyService);
  private destroyRef = inject(DestroyRef);
  session = inject(SessionService);
  reg = inject(MeetupRegistrationService);

  meetup = signal<Meetup | null>(null);
  loading = signal(true);
  notFound = signal(false);
  activeImage = signal(0);

  reviews = signal<Review[]>([]);
  reviewsLoading = signal(true);
  reviewsError = signal(false);

  myRating = signal(0);
  myComment = '';
  sendingReview = signal(false);
  reviewSent = signal(false);

  private pendingJoin: string | null = null;

  images = computed<MediaRef[]>(() => (this.meetup()?.attachments ?? []).filter(a => !a.type || a.type === 'image' || a.type === 'video'));
  title = computed(() => (this.meetup() ? meetupTitle(this.meetup()!) : ''));
  governorate = computed(() => (this.meetup() ? meetupGovernorate(this.meetup()!) : ''));
  mapsUrl = computed(() => (this.meetup() ? meetupMapsUrl(this.meetup()!) : ''));
  spots = computed(() => {
    const m = this.meetup();
    return m && (!m.state || m.state === 'upcoming') ? spotsLabel(m) : '';
  });
  action = computed(() => meetupAction(this.meetup()!, { kitchen: this.session.isKitchen(), role: this.session.role() }));
  status = computed(() => { const a = this.action(); return a.kind === 'leave' || a.kind === 'status' ? a.status : ''; });
  statusTone = computed(() => { const a = this.action(); return a.kind === 'leave' || a.kind === 'status' ? a.tone : 'success'; });
  joinHint = computed(() => { const a = this.action(); return a.kind === 'join' ? a.hint ?? '' : ''; });

  rows = computed<Row[]>(() => {
    const m = this.meetup();
    if (!m) return [];
    const rows: Row[] = [
      { icon: 'info-location', label: 'المكان', text: meetupPlace(m) || '—' },
      { icon: 'info-calendar', label: 'التاريخ', text: `${hijriDay(m.date)} · ${gregorianDate(m.date)}` },
      { icon: 'info-clock', label: 'الوقت', text: timeRange(m.date, m.end_date) },
      { icon: 'info-user', label: 'المتطوعون', text: !m.state || m.state === 'upcoming' ? needText(m) : `${formatCount(m.number_of_attendees ?? 0)} متطوع مسجل` },
    ];
    if (m.target_meals) rows.push({ icon: 'utensils', label: 'الوجبات المستهدفة', text: `${formatCount(m.target_meals)} وجبة` });
    if (m.beneficiaries_count) rows.push({ icon: 'users', label: 'عدد المستفيدين', text: `${formatCount(m.beneficiaries_count)} مستفيد` });
    return rows;
  });
  progress = computed(() => {
    const m = this.meetup();
    if (!m?.number_of_needed_attendees) return 0;
    return Math.min(100, Math.round(((m.number_of_attendees ?? 0) / m.number_of_needed_attendees) * 100));
  });
  owner = computed(() => {
    const o = this.meetup()?.owner;
    return o && typeof o === 'object' ? o : null;
  });
  ownerAvatar = computed(() => (this.owner()?.profilePicture ? mediaUrl(this.owner()!.profilePicture) : null));
  isOwner = computed(() => {
    const o = this.meetup()?.owner;
    const ownerId = o && typeof o === 'object' ? o._id : o;
    return this.session.isAdmin() || (!!ownerId && ownerId === this.session.userId());
  });
  canReview = computed(() => {
    const m = this.meetup();
    return !!m && m.state === 'completed' && m.my_registration?.status === 'approved' && !m.my_review && !this.reviewSent();
  });
  myReviewPending = computed(() => this.reviewSent() || this.meetup()?.my_review?.status === 'pending');

  ngOnInit(): void {
    const joinId = this.route.snapshot.queryParamMap.get('join');
    if (joinId) {
      if (this.session.isLoggedIn()) this.pendingJoin = joinId;
      this.router.navigate([], { relativeTo: this.route, queryParams: { join: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const id = params.get('id');
      if (id) this.load(id);
    });
  }

  private load(id: string): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.activeImage.set(0);
    this.reviewSent.set(false);
    this.myRating.set(0);
    this.myComment = '';
    this.meetupsApi.get(id).subscribe({
      next: m => {
        this.meetup.set(m);
        this.loading.set(false);
        if (this.pendingJoin === m._id && !m.my_registration) void this.join();
        this.pendingJoin = null;
      },
      error: () => {
        this.notFound.set(true);
        this.loading.set(false);
      },
    });
    this.loadReviews(id);
  }

  loadReviews(id = this.meetup()?._id): void {
    if (!id) return;
    this.reviewsLoading.set(true);
    this.reviewsError.set(false);
    this.meetupsApi.reviews(id, { limit: 20 }).subscribe({
      next: res => {
        this.reviews.set(res.items);
        this.reviewsLoading.set(false);
      },
      error: () => {
        this.reviewsLoading.set(false);
        this.reviewsError.set(true);
      },
    });
  }

  imageUrl(img: MediaRef | undefined): string {
    return img ? mediaUrl(img, MEETUP_FALLBACK_IMAGE) : MEETUP_FALLBACK_IMAGE;
  }

  stepImage(delta: number): void {
    const n = this.images().length;
    if (n > 1) this.activeImage.set((this.activeImage() + delta + n) % n);
  }

  async join(): Promise<void> {
    const m = this.meetup();
    if (!m) return;
    const updated = await this.reg.join(m, `/meetups/${m._id}`);
    if (updated) this.meetup.set({ ...m, ...updated });
  }

  async leave(): Promise<void> {
    const m = this.meetup();
    if (!m) return;
    const updated = await this.reg.requestLeave(m);
    if (updated) this.meetup.set({ ...m, ...updated });
  }

  submitReview(): void {
    const m = this.meetup();
    if (!m || !this.myRating() || this.sendingReview()) return;
    this.sendingReview.set(true);
    this.meetupsApi
      .addReview(m._id, this.myRating(), this.myComment.trim() || undefined)
      .pipe(finalize(() => this.sendingReview.set(false)))
      .subscribe({
        next: () => {
          this.reviewSent.set(true);
          this.notify.success('شكرًا لك! سيظهر رأيك بعد مراجعة المنظم');
        },
        error: err => this.notify.error(meetupErrorMessage(err)),
      });
  }

  reviewerName(r: Review): string {
    return typeof r.user === 'object' && r.user ? r.user.name : 'متطوع';
  }
  reviewerAvatar(r: Review): string | null {
    return typeof r.user === 'object' && r.user?.profilePicture ? mediaUrl(r.user.profilePicture) : null;
  }
  ago(d: string): string {
    return timeAgo(d);
  }
  count(n: number | null | undefined): string {
    return formatCount(n ?? 0);
  }
}
