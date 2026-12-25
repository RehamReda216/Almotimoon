import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { MediaRef, Meetup } from '../../../../../libs/models/api.models';
import { AuthService } from '../../../../../libs/services/api/auth.service';
import { MeetupsService } from '../../../../../libs/services/api/content.services';
import { SessionService } from '../../../../../libs/services/session.service';
import { ConfirmService } from '../../../../../libs/ui/confirm.service';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import { EmptyStateComponent, LoaderComponent } from '../../../../../libs/ui/ui.components';
import { ArDatePipe, ArNumberPipe, ArTextPipe, MediaPipe } from '../../../../../libs/utils/format';

@Component({
  selector: 'app-meetup-details',
  standalone: true,
  imports: [RouterLink, LoaderComponent, EmptyStateComponent, MediaPipe, ArTextPipe, ArDatePipe, ArNumberPipe],
  templateUrl: './meetup-details.component.html',
})
export class MeetupDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private meetupsService = inject(MeetupsService);
  private auth = inject(AuthService);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);
  private destroyRef = inject(DestroyRef);
  session = inject(SessionService);

  meetup = signal<Meetup | null>(null);
  loading = signal(true);
  notFound = signal(false);
  busy = signal(false);
  activeImage = signal<MediaRef | null>(null);

  images = computed(() => (this.meetup()?.attachments ?? []).filter(a => !a.type || a.type === 'image' || a.type === 'video'));
  isPast = computed(() => {
    const m = this.meetup();
    return !!m && new Date(m.date) < new Date();
  });
  isRegistered = computed(() => {
    const id = this.meetup()?._id;
    return !!id && !!this.session.user()?.registeredMeetups?.includes(id);
  });
  isFull = computed(() => {
    const m = this.meetup();
    return !!m?.number_of_needed_attendees && (m.number_of_attendees ?? 0) >= m.number_of_needed_attendees;
  });
  progress = computed(() => {
    const m = this.meetup();
    if (!m?.number_of_needed_attendees) return 0;
    return Math.min(100, Math.round(((m.number_of_attendees ?? 0) / m.number_of_needed_attendees) * 100));
  });
  ownerName = computed(() => {
    const o = this.meetup()?.owner;
    return o && typeof o === 'object' ? o.name : '';
  });
  isOwner = computed(() => {
    const o = this.meetup()?.owner;
    const ownerId = o && typeof o === 'object' ? o._id : o;
    return this.session.isAdmin() || (!!ownerId && ownerId === this.session.userId());
  });
  location = computed(() => {
    const m = this.meetup();
    if (!m) return '';
    return [m.location_ar || m.location_en, m.city_ar || m.city_en, m.country_ar || m.country_en].filter(Boolean).join('، ');
  });
  mapUrl = computed(() => {
    const m = this.meetup();
    return m?.latitude != null && m?.longitude != null ? `https://www.google.com/maps?q=${m.latitude},${m.longitude}` : null;
  });

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const id = params.get('id');
      if (id) this.load(id);
    });
  }

  private load(id: string, silent = false): void {
    if (!silent) this.loading.set(true);
    this.notFound.set(false);
    this.meetupsService.get(id).subscribe({
      next: m => {
        this.meetup.set(m);
        if (!silent) this.activeImage.set(this.images()[0] ?? null);
        this.loading.set(false);
      },
      error: () => {
        this.notFound.set(true);
        this.loading.set(false);
      },
    });
  }

  private goLogin(): void {
    this.router.navigate(['/auth/login'], { queryParams: { returnUrl: this.router.url } });
  }

  register(): void {
    const m = this.meetup();
    const userId = this.session.userId();
    if (!m || this.busy()) return;
    if (!this.session.isLoggedIn() || !userId) return this.goLogin();
    if (!this.session.isUser()) return;

    this.busy.set(true);
    this.meetupsService
      .register(userId, m._id)
      .pipe(
        switchMap(() => this.auth.loadProfile()),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.notify.success('تم تسجيلك في التجمع، جزاك الله خيراً');
          this.load(m._id, true);
        },
        error: err => {
          this.notify.error(err);
          this.load(m._id, true);
        },
      });
  }

  async unregister(): Promise<void> {
    const m = this.meetup();
    const userId = this.session.userId();
    if (!m || !userId || this.busy()) return;
    const feedback = await this.confirm.prompt({
      title: 'إلغاء التسجيل',
      message: 'هل تريد إلغاء تسجيلك؟',
      label: 'سبب الانسحاب (اختياري)',
      confirmText: 'إلغاء التسجيل',
      danger: true,
    });
    if (feedback === null) return;

    this.busy.set(true);
    this.meetupsService
      .unregister(userId, m._id, feedback || undefined)
      .pipe(
        switchMap(() => this.auth.loadProfile()),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.notify.success('تم إلغاء تسجيلك');
          this.load(m._id, true);
        },
        error: err => this.notify.error(err),
      });
  }
}
