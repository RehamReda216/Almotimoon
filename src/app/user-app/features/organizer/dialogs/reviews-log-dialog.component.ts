import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { forkJoin } from 'rxjs';
import { Meetup, Review } from '../../../../libs/models/api.models';
import { ReviewsService } from '../../../../libs/services/api/community.services';
import { AvatarComponent, DialogComponent, NotifyService, SkeletonComponent } from '../../../../libs/ui/design';
import { AppError } from '../../../../libs/utils/errors';
import { ar, mediaUrl } from '../../../../libs/utils/format';
import { OrgConfirmDialogComponent } from './org-confirm-dialog.component';

/**
 * org-d7 (published) / org-d9 (hidden): the meetup's moderated reviews; hide a published one ("إزالة من العرض")
 * or republish a hidden one ("إعادة للنشر", confirmed with the org-d8 copy).
 *   <app-reviews-log-dialog [(open)]="logOpen" [meetup]="m" (changed)="reloadReviews()" />
 */
@Component({
  selector: 'app-reviews-log-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, AvatarComponent, SkeletonComponent, OrgConfirmDialogComponent],
  template: `
    <app-dialog [(open)]="open" look="dialog" closeStyle="soft" [ariaLabel]="heading()" panelClass="sm:!max-w-[650px]">
      <div dialogHeader class="flex min-h-10 shrink-0 items-center pe-12">
        <h2 class="text-[20px] font-medium leading-8 text-[#6D632C] sm:text-[24px] sm:leading-9">{{ heading() }}</h2>
      </div>
      <div class="flex flex-col pt-[17px]">
        <p class="text-[9px] leading-[14px] text-muted">راجعي التقييمات المعتمدة وتحكمي في ظهورها على صفحة التجمع.</p>

        <div class="flex flex-col gap-2.5 pt-4">
          @if (loading()) {
            @for (i of [1, 2]; track i) { <app-skeleton class="h-[149px] w-full rounded-10" /> }
          } @else if (error()) {
            <div class="flex flex-col items-center gap-3 py-8 text-center">
              <p class="text-[13px] text-danger-text">{{ error() }}</p>
              <button type="button" class="rounded-lg border-[0.67px] border-line px-4 py-2 text-[12px] text-ink hover:bg-white" (click)="load()">إعادة المحاولة</button>
            </div>
          } @else if (!items().length) {
            <div class="flex flex-col items-center gap-1 py-10 text-center">
              <p class="text-[13px] font-medium text-ink">لا توجد تقييمات معتمدة لهذا التجمع بعد</p>
              <p class="text-[11px] text-muted">تظهر هنا التقييمات بعد الموافقة عليها من طلبات التقييم.</p>
            </div>
          } @else {
            @for (r of items(); track r._id) {
              <article class="flex flex-col rounded-10 border-[0.67px] border-line bg-[#FFFEFA] p-[13px]">
                <div class="flex items-center gap-2.5">
                  <app-avatar [src]="avatar(r)" [name]="name(r)" [size]="38" />
                  <div class="flex min-w-0 flex-1 flex-col gap-[3px]">
                    <p class="truncate text-[10px] font-bold leading-[15px] text-[#49421D]">{{ name(r) }}</p>
                    <p class="text-right text-[11px] leading-4 text-[#D8A22D]" [attr.aria-label]="'التقييم ' + r.rating + ' من 5'">{{ stars(r.rating) }}</p>
                  </div>
                  @if (r.status === 'published') {
                    <span class="shrink-0 rounded-full bg-success-soft px-2 py-[5px] text-[7px] leading-[10px] text-success">منشور</span>
                  }
                </div>
                @if (r.comment) {
                  <div class="py-2.5">
                    <p class="rounded-[7px] bg-page p-[9px] text-[9px] leading-4 text-[#49421D]">{{ r.comment }}</p>
                  </div>
                } @else {
                  <div class="h-2.5"></div>
                }
                <div class="flex justify-start" dir="rtl">
                  @if (r.status === 'published') {
                    <button type="button" class="inline-flex h-[29px] items-center rounded-lg border-[0.67px] border-[#D8C992] bg-[#FBF4DC] px-3 text-[8px] leading-3 text-[#6D632C] transition hover:brightness-95 disabled:opacity-60"
                      [disabled]="busy() === r._id" (click)="hide(r)">إزالة من العرض</button>
                  } @else {
                    <button type="button" class="inline-flex h-[29px] items-center rounded-lg border-[0.67px] border-primary-600 bg-primary-600 px-3 text-[8px] leading-3 text-white transition hover:bg-primary-700 disabled:opacity-60"
                      [disabled]="busy() === r._id" (click)="republish(r)">إعادة للنشر</button>
                  }
                </div>
              </article>
            }
          }
        </div>
      </div>
    </app-dialog>

    <!-- org-d8 -->
    <app-org-confirm-dialog [(open)]="confirmOpen" variant="publish" title="تأكيد نشر التقييم" message="هل أنت متأكد من نشر هذا التقييم؟"
      description="سيظهر بشكل علني على صفحة المشروع." confirmText="نعم، نشر الآن" cancelText="إلغاء"
      [busy]="!!pending() && busy() === pending()!._id" (confirmed)="confirmRepublish()" />
  `,
})
export class ReviewsLogDialogComponent {
  private reviews = inject(ReviewsService);
  private notify = inject(NotifyService);

  open = model(false);
  meetup = input<Meetup | null>(null);
  changed = output<void>();

  items = signal<Review[]>([]);
  loading = signal(false);
  error = signal('');
  busy = signal<string | null>(null);
  pending = signal<Review | null>(null);
  confirmOpen = signal(false);
  heading = computed(() => {
    const m = this.meetup();
    return `سجل تقييمات: ${m ? ar(m.title_ar, m.title_en) : ''}`;
  });

  constructor() {
    effect(() => {
      if (this.open() && this.meetup()) untracked(() => this.load());
    });
  }

  load(): void {
    const m = this.meetup();
    if (!m) return;
    this.loading.set(true);
    this.error.set('');
    forkJoin([
      this.reviews.forOrganizer({ meetup: m._id, status: 'published', limit: 100 }),
      this.reviews.forOrganizer({ meetup: m._id, status: 'hidden', limit: 100 }),
    ]).subscribe({
      next: ([pub, hid]) => {
        this.items.set([...pub.items, ...hid.items]);
        this.loading.set(false);
      },
      error: (e: AppError) => {
        this.error.set(e?.message || 'تعذر تحميل التقييمات');
        this.loading.set(false);
      },
    });
  }

  name(r: Review): string {
    return typeof r.user === 'object' && r.user ? r.user.name : 'متطوع';
  }

  avatar(r: Review): string | null {
    return typeof r.user === 'object' && r.user?.profilePicture?.url ? mediaUrl(r.user.profilePicture, '') : null;
  }

  stars(n: number): string {
    const k = Math.max(0, Math.min(5, Math.round(n || 0)));
    return '★'.repeat(k) + '☆'.repeat(5 - k);
  }

  hide(r: Review): void {
    this.setStatus(r, 'hidden', 'تمت إزالة التقييم من العرض');
  }

  /** org-d8 confirm, then publish. */
  republish(r: Review): void {
    this.pending.set(r);
    this.confirmOpen.set(true);
  }

  confirmRepublish(): void {
    const r = this.pending();
    if (r) this.setStatus(r, 'published', 'تم نشر التقييم', () => this.confirmOpen.set(false));
  }

  private setStatus(r: Review, status: 'published' | 'hidden', msg: string, done?: () => void): void {
    this.busy.set(r._id);
    this.reviews.setStatus(r._id, status).subscribe({
      next: () => {
        this.busy.set(null);
        done?.();
        this.items.update(list => list.map(x => (x._id === r._id ? { ...x, status } : x)));
        this.notify.success(msg);
        this.changed.emit();
      },
      error: (e: AppError) => {
        this.busy.set(null);
        this.notify.error(e, 'تعذر تحديث التقييم');
      },
    });
  }
}
