import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Meetup } from '../../../../libs/models/api.models';
import { MeetupsService } from '../../../../libs/services/api/content.services';
import { SessionService } from '../../../../libs/services/session.service';
import { ButtonComponent, DsEmptyStateComponent, GatheringCardComponent, NotifyService, SkeletonComponent } from '../../../../libs/ui/design';
import { AppError } from '../../../../libs/utils/errors';
import { HomeHeadingComponent } from './home-heading.component';

/**
 * "التجمعات القادمة": the next two upcoming meetups (GET /api/meetups?state=upcoming&sort=date_asc) as foundation
 * `app-gathering-card variant="home"`. "انضم للتجمع" joins directly (guests go to login first and come back here).
 */
@Component({
  selector: 'app-home-meetups',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent, GatheringCardComponent, SkeletonComponent, DsEmptyStateComponent, HomeHeadingComponent],
  host: { class: 'block' },
  template: `
    <section class="container-content flex flex-col gap-8 px-2 md:gap-10 md:px-4 lg:px-0" aria-labelledby="home-meetups-title">
      <app-home-heading id="home-meetups-title" title="التجمعات القادمة" [lineMd]="160" />

      @if (loading()) {
        <div class="grid grid-cols-1 gap-4 px-2 md:grid-cols-2 md:gap-6 md:px-3 lg:gap-[84px] lg:px-[60px]">
          <app-skeleton variant="meetup-card" />
          <app-skeleton variant="meetup-card" class="hidden md:block" />
        </div>
      } @else if (error()) {
        <app-ds-empty title="تعذر تحميل التجمعات" text="تحقق من اتصالك ثم حاول مرة أخرى.">
          <button appBtn size="sm" type="button" (click)="load()">إعادة المحاولة</button>
        </app-ds-empty>
      } @else if (meetups().length) {
        <div class="grid grid-cols-1 gap-4 px-2 md:grid-cols-2 md:gap-6 md:px-3 lg:gap-[84px] lg:px-[60px]">
          @for (m of meetups(); track m._id) {
            <app-gathering-card [meetup]="m" variant="home" [joining]="joining() === m._id" (join)="join($event)"
              [class]="meetups().length === 1 ? 'md:col-span-2 md:mx-auto md:w-[518px] md:max-w-full' : ''" />
          }
        </div>
      } @else {
        <app-ds-empty title="لا توجد تجمعات قادمة حاليًا" text="تابعنا، سننشر التجمعات الجديدة قريبًا.">
          <a appBtn="secondary" size="sm" routerLink="/meetups">تصفح التجمعات</a>
        </app-ds-empty>
      }
    </section>
  `,
})
export class HomeMeetupsComponent implements OnInit {
  private meetupsService = inject(MeetupsService);
  private session = inject(SessionService);
  private router = inject(Router);
  private notify = inject(NotifyService);

  meetups = signal<Meetup[]>([]);
  loading = signal(true);
  error = signal(false);
  joining = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.meetupsService.list({ state: 'upcoming', sort: 'date_asc', per_page: 2 }).subscribe({
      next: res => {
        this.meetups.set(res.items.slice(0, 2));
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  join(m: Meetup): void {
    if (!this.session.isUser()) {
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl: '/home' } });
      return;
    }
    this.joining.set(m._id);
    this.meetupsService.join(m._id).subscribe({
      next: updated => {
        this.joining.set(null);
        this.meetups.update(list => list.map(x => (x._id === m._id ? { ...x, ...updated } : x)));
        this.notify.success(
          updated?.my_registration?.status === 'pending' ? 'تم إرسال طلب انضمامك، بانتظار موافقة المنظم' : 'تم تسجيلك في التجمع، نراك هناك!',
        );
      },
      error: (e: AppError) => {
        this.joining.set(null);
        this.notify.error(e, 'تعذر الانضمام للتجمع');
      },
    });
  }
}
