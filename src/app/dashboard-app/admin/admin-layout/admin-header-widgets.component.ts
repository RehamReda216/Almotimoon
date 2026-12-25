import { ChangeDetectionStrategy, Component, ElementRef, HostListener, OnDestroy, OnInit, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Subscription, forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { AdminService, NotificationsService } from '../../../libs';
import { AdminMeetupRow, AdminOrganizer, AdminVolunteer, AppNotification } from '../../../libs/models/api.models';
import { timeAgo } from '../../../libs/utils/arabic-dates';
import { DashIconComponent } from '../../shared/dash-icon.component';

interface SearchResults {
  volunteers: AdminVolunteer[];
  organizers: AdminOrganizer[];
  meetups: AdminMeetupRow[];
}

/** "بحث عام..." — searches volunteers, organizers and meetups at once. */
@Component({
  selector: 'admin-global-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DashIconComponent],
  host: { class: 'relative block' },
  template: `
    <form role="search" (submit)="$event.preventDefault(); go('volunteers')">
      <input type="search" [value]="q()" (input)="onInput($any($event.target).value)" (focus)="open.set(!!q())" placeholder="بحث عام..." aria-label="بحث عام"
        class="h-[34px] w-full rounded-[40px] border-[1.33px] border-[rgba(55,98,77,0.09)] bg-[#F7F4EA] py-1.5 pe-8 ps-3 text-[13px] text-ink-dash placeholder:text-ink-dash/50 focus:border-primary-300 focus:outline-none focus:ring-[3px] focus:ring-primary-100"
        [class]="compact() ? '' : 'lg:w-[150px]'" />
      <dash-icon name="search" [size]="13" class="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-ink-dash/60" />
    </form>
    @if (open()) {
      <div class="absolute top-[calc(100%+8px)] z-50 w-[min(340px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-[rgba(55,98,77,0.09)] bg-white py-2 shadow-dropdown animate-fade-in"
        [class]="compact() ? 'right-0' : 'left-0'">
        @if (loading()) {
          <p class="px-4 py-3 text-[12px] text-[#7A9E8A]">جارٍ البحث…</p>
        } @else {
          @if (results(); as r) {
          @if (!r.volunteers.length && !r.organizers.length && !r.meetups.length) {
            <p class="px-4 py-3 text-[12px] text-[#7A9E8A]">لا توجد نتائج لـ «{{ q() }}»</p>
          }
          @if (r.volunteers.length) {
            <p class="px-4 pb-1 pt-1 text-[10px] font-bold text-[#7A9E8A]">متطوعين</p>
            @for (v of r.volunteers; track v._id) {
              <button type="button" (click)="go('volunteers')" class="flex w-full items-center justify-between px-4 py-1.5 text-start text-[13px] hover:bg-primary-50">
                <span class="truncate font-medium">{{ v.name }}</span><span class="text-[11px] text-[#7A9E8A]">{{ v.impact_points ?? 0 }} نقطة</span>
              </button>
            }
          }
          @if (r.organizers.length) {
            <p class="px-4 pb-1 pt-2 text-[10px] font-bold text-[#7A9E8A]">منظمين تجمعات</p>
            @for (o of r.organizers; track o._id) {
              <button type="button" (click)="go('organizers')" class="flex w-full items-center justify-between px-4 py-1.5 text-start text-[13px] hover:bg-primary-50">
                <span class="truncate font-medium">{{ o.name }}</span><span class="text-[11px] text-[#7A9E8A]">{{ o.meetups_count }} تجمع</span>
              </button>
            }
          }
          @if (r.meetups.length) {
            <p class="px-4 pb-1 pt-2 text-[10px] font-bold text-[#7A9E8A]">التجمعات</p>
            @for (m of r.meetups; track m._id) {
              <button type="button" (click)="go('meetups')" class="flex w-full items-center justify-between gap-2 px-4 py-1.5 text-start text-[13px] hover:bg-primary-50">
                <span class="truncate font-medium">{{ m.title_ar || m.title_en }}</span><span class="shrink-0 text-[11px] text-[#7A9E8A]">{{ m.governorate || m.city_ar }}</span>
              </button>
            }
          }
          }
        }
      </div>
    }
  `,
})
export class AdminGlobalSearchComponent implements OnDestroy {
  private admin = inject(AdminService);
  private router = inject(Router);
  private el = inject(ElementRef<HTMLElement>);
  compact = input(false);
  q = signal('');
  open = signal(false);
  loading = signal(false);
  results = signal<SearchResults | null>(null);
  private timer?: ReturnType<typeof setTimeout>;
  private sub?: Subscription;

  onInput(v: string): void {
    this.q.set(v);
    clearTimeout(this.timer);
    const term = v.trim();
    if (term.length < 2) {
      this.open.set(false);
      return;
    }
    this.timer = setTimeout(() => this.run(term), 300);
  }

  private run(term: string): void {
    this.open.set(true);
    this.loading.set(true);
    this.sub?.unsubscribe();
    const safe = <T>(o: import('rxjs').Observable<{ items: T[] }>) => o.pipe(map(r => r.items.slice(0, 4)), catchError(() => of([] as T[])));
    this.sub = forkJoin({
      volunteers: safe(this.admin.volunteers({ q: term, limit: 4 })),
      organizers: safe(this.admin.organizers({ q: term, limit: 4 })),
      meetups: safe(this.admin.meetups({ q: term, limit: 4 })),
    }).subscribe(r => {
      this.results.set(r);
      this.loading.set(false);
    });
  }

  go(page: 'volunteers' | 'organizers' | 'meetups'): void {
    const term = this.q().trim();
    if (!term) return;
    this.open.set(false);
    this.router.navigate(['/admin', page], { queryParams: { q: term } });
  }

  @HostListener('document:click', ['$event'])
  onDoc(e: MouseEvent): void {
    if (this.open() && !this.el.nativeElement.contains(e.target as Node)) this.open.set(false);
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
    this.sub?.unsubscribe();
  }
}

/** Header bell (32px, r12, #EFF6F2) with the red unread dot and a notifications dropdown. */
@Component({
  selector: 'admin-bell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DashIconComponent, RouterLink],
  host: { class: 'relative block' },
  template: `
    <button type="button" (click)="toggle()" [attr.aria-expanded]="open()" aria-haspopup="menu"
      [attr.aria-label]="notifications.hasUnread() ? 'الإشعارات، ' + notifications.unreadCount() + ' غير مقروءة' : 'الإشعارات'"
      class="relative grid h-8 w-8 place-items-center rounded-xl bg-primary-50 text-primary-700 transition hover:bg-primary-100">
      <dash-icon name="bell" [size]="15" />
      @if (notifications.hasUnread()) {
        <span class="absolute right-[5px] top-[4px] h-2 w-2 rounded-full border-2 border-white bg-danger-alert"></span>
      }
    </button>
    @if (open()) {
      <div role="menu" class="absolute left-0 top-[calc(100%+8px)] z-50 w-[min(320px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-[rgba(55,98,77,0.09)] bg-white shadow-dropdown animate-fade-in">
        <div class="flex items-center justify-between border-b border-[rgba(55,98,77,0.09)] px-4 py-2.5">
          <p class="text-[13px] font-bold">الإشعارات</p>
          @if (notifications.hasUnread()) {
            <button type="button" (click)="readAll()" class="text-[11px] font-bold text-primary-600 hover:underline">تعيين الكل كمقروء</button>
          }
        </div>
        <ul class="max-h-80 overflow-y-auto">
          @for (n of notifications.items().slice(0, 8); track n._id) {
            <li>
              @if (n.link) {
                <a [routerLink]="n.link" (click)="read(n)" class="block px-4 py-2.5 hover:bg-primary-50" [class.bg-[#FAF9F4]]="!n.read">
                  <p class="text-[12px] font-bold text-ink-dash">{{ n.title }}</p>
                  @if (n.body) { <p class="line-clamp-2 text-[11px] text-[#7A9E8A]">{{ n.body }}</p> }
                  <p class="mt-0.5 text-[10px] text-[#7A9E8A]">{{ ago(n.createdAt) }}</p>
                </a>
              } @else {
                <button type="button" (click)="read(n)" class="block w-full px-4 py-2.5 text-start hover:bg-primary-50" [class.bg-[#FAF9F4]]="!n.read">
                  <p class="text-[12px] font-bold text-ink-dash">{{ n.title }}</p>
                  @if (n.body) { <p class="line-clamp-2 text-[11px] text-[#7A9E8A]">{{ n.body }}</p> }
                  <p class="mt-0.5 text-[10px] text-[#7A9E8A]">{{ ago(n.createdAt) }}</p>
                </button>
              }
            </li>
          } @empty {
            <li class="px-4 py-6 text-center text-[12px] text-[#7A9E8A]">لا توجد إشعارات</li>
          }
        </ul>
      </div>
    }
  `,
})
export class AdminBellComponent implements OnInit, OnDestroy {
  notifications = inject(NotificationsService);
  private el = inject(ElementRef<HTMLElement>);
  open = signal(false);
  private timer?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.load();
    this.timer = setInterval(() => this.load(), 60_000);
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }

  private load(): void {
    this.notifications.list({ page: 1, limit: 10 }).subscribe({ error: () => undefined });
  }

  toggle(): void {
    this.open.set(!this.open());
  }

  read(n: AppNotification): void {
    if (!n.read) this.notifications.read(n._id).subscribe({ error: () => undefined });
    this.open.set(false);
  }

  readAll(): void {
    this.notifications.readAll().subscribe({ error: () => undefined });
  }

  ago(d: string): string {
    return timeAgo(d);
  }

  @HostListener('document:click', ['$event'])
  onDoc(e: MouseEvent): void {
    if (this.open() && !this.el.nativeElement.contains(e.target as Node)) this.open.set(false);
  }
}
