import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, forkJoin, map, tap } from 'rxjs';
import { Feedback, FeedbackStatus, Review } from '../../../../libs/models/api.models';
import { FeedbackService, ReviewsService } from '../../../../libs/services/api/community.services';
import { AppError } from '../../../../libs/utils/errors';
import { mediaUrl } from '../../../../libs/utils/format';
import { OrgConfirmDialogComponent } from '../dialogs/org-confirm-dialog.component';
import { OrgConfirmState } from './confirm-state';
import {
  AvatarComponent, DsEmptyStateComponent, NotifyService, SegmentOption, SegmentedComponent, SkeletonComponent, timeAgo,
} from '../../../../libs/ui/design';

type Tab = 'suggestions' | 'complaints' | 'reviews';

const FEEDBACK_STATUS: Record<FeedbackStatus, string> = { new: 'جديدة', in_progress: 'قيد المتابعة', resolved: 'تمت المعالجة' };

/**
 * "اقتراحات وشكاوى المتطوعين" (org-1 complaints, org-2 review requests, org-3 suggestions; org-c-tabs, org-c-article).
 */
@Component({
  selector: 'app-org-feedback-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SegmentedComponent, AvatarComponent, SkeletonComponent, DsEmptyStateComponent, OrgConfirmDialogComponent],
  host: { class: 'block' },
  template: `
    <section class="flex flex-col items-center" aria-labelledby="org-feedback-title">
      <h2 id="org-feedback-title" class="text-center text-[23px] font-medium leading-[34px] text-primary-700">اقتراحات وشكاوى المتطوعين</h2>
      <p class="pt-1.5 text-center text-[12px] leading-[18px] text-muted">تابعي ملاحظات المجتمع وحوليها إلى أثر أفضل.</p>

      <div class="w-full pt-5 text-center md:w-auto">
        <app-segmented look="tabs" ariaLabel="أنواع ملاحظات المتطوعين" [options]="tabs()" [value]="tab()" (changed)="tab.set($event)"
          class="w-full md:w-auto [&_button]:!gap-1 [&_button]:!px-1.5 md:[&_button]:!gap-2 md:[&_button]:!px-2 md:[&_button]:min-w-[125px]" [block]="true" />
      </div>

      <div class="w-full pt-4">
        @if (loading()) {
          <div class="mx-auto flex max-w-[868px] flex-col gap-2.5">
            @for (i of [1, 2, 3]; track i) { <app-skeleton class="h-[70px] w-full rounded-10" /> }
          </div>
        } @else if (error()) {
          <app-ds-empty title="تعذر تحميل الملاحظات" [text]="error()!" icon="exclamation-triangle">
            <button type="button" class="text-[13px] font-bold text-primary-700 underline" (click)="load()">إعادة المحاولة</button>
          </app-ds-empty>
        } @else {
          @switch (tab()) {
            @case ('reviews') {
              @if (reviews().length) {
                <div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                  @for (r of reviews(); track r._id) {
                    <!-- org-c-article -->
                    <article class="flex flex-col rounded-[11px] border-[0.67px] border-line bg-white p-[15px]">
                      <div class="flex items-center gap-2.5">
                        <app-avatar [src]="avatarOf(r)" [name]="nameOf(r)" [size]="42" />
                        <div class="flex min-w-0 flex-col gap-[3px]">
                          <p class="truncate text-[11px] font-bold leading-4 text-[#49421D]">{{ nameOf(r) }}</p>
                          <p class="truncate text-[8px] leading-3 text-muted">{{ meetupTitle(r) }}</p>
                        </div>
                      </div>
                      <p class="flex gap-0.5 pt-3 text-[17px] leading-[26px]" [attr.aria-label]="'التقييم ' + r.rating + ' من 5'">
                        @for (s of stars; track s) { <span aria-hidden="true" [class]="s <= r.rating ? 'text-[#D8A22D]' : 'text-[#D8A22D]/25'">★</span> }
                      </p>
                      <div class="pt-2.5">
                        <p class="rounded-[7px] bg-paper p-[9px] text-[9px] leading-4 text-[#49421D]">{{ r.comment || 'بدون تعليق' }}</p>
                      </div>
                      <div class="mt-auto flex justify-end gap-[7px] pt-2.5">
                        <button type="button" class="rounded-lg border-[0.67px] border-primary-600 bg-primary-600 px-2.5 py-[7px] text-[8px] leading-3 text-white transition hover:bg-primary-700 disabled:opacity-50"
                          [disabled]="busy() === r._id" (click)="publish(r)">موافقة ونشر</button>
                        <button type="button" class="rounded-lg border-[0.67px] border-line px-2.5 py-[7px] text-[8px] leading-3 text-[#49421D] transition hover:bg-page disabled:opacity-50"
                          [disabled]="busy() === r._id" (click)="reject(r)">رفض</button>
                      </div>
                    </article>
                  }
                </div>
              } @else {
                <app-ds-empty title="لا توجد طلبات تقييم" text="ستظهر هنا تقييمات المتطوعين الجديدة لمراجعتها قبل النشر." />
              }
            }
            @default {
              @if (feedbackList().length) {
                <div class="mx-auto flex flex-col gap-2.5" [class]="tab() === 'complaints' ? 'max-w-none' : 'max-w-[868px]'">
                  @for (f of feedbackList(); track f._id; let i = $index) {
                    <article class="rounded-10 border-[0.67px] border-[#E6E8DC] bg-white" [class.shadow-[0_4px_4px_rgba(0,0,0,0.2)]]="tab() === 'complaints'">
                      <button type="button" class="flex w-full items-center gap-3.5 px-[15px] py-3 text-start" [attr.aria-expanded]="expanded() === f._id" (click)="toggle(f._id)">
                        <span class="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-[#E1EEE7] text-[11px] leading-4 text-success">{{ i + 1 }}</span>
                        <span class="flex min-w-0 flex-1 flex-col">
                          <span class="pb-1 text-[11px] font-medium leading-4 text-success" [class.truncate]="expanded() !== f._id">{{ f.message }}</span>
                          <span class="text-[8px] leading-3 text-muted">{{ metaOf(f) }}</span>
                        </span>
                        @if (f.status !== 'new') {
                          <span class="shrink-0 rounded-full px-2 py-0.5 text-[9px] leading-3" [class]="f.status === 'resolved' ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning'">{{ statusLabel(f.status) }}</span>
                        }
                      </button>
                      @if (expanded() === f._id) {
                        <div class="flex flex-wrap items-center justify-between gap-2 border-t border-line px-[15px] py-2.5">
                          <span class="text-[10px] leading-4 text-muted">
                            @if (meetupOf(f); as m) { التجمع: {{ m }} }
                            @if (againstOf(f); as a) { · بخصوص: {{ a }} }
                          </span>
                          <span class="flex gap-1.5">
                            @if (f.status === 'new') {
                              <button type="button" class="rounded-lg border-[0.67px] border-line px-2.5 py-1.5 text-[10px] text-[#49421D] hover:bg-page disabled:opacity-50" [disabled]="busy() === f._id" (click)="setStatus(f, 'in_progress')">قيد المتابعة</button>
                            }
                            @if (f.status !== 'resolved') {
                              <button type="button" class="rounded-lg bg-primary-600 px-2.5 py-1.5 text-[10px] text-white hover:bg-primary-700 disabled:opacity-50" [disabled]="busy() === f._id" (click)="setStatus(f, 'resolved')">تمت المعالجة</button>
                            }
                          </span>
                        </div>
                      }
                    </article>
                  }
                </div>
              } @else {
                <app-ds-empty [title]="tab() === 'complaints' ? 'لا توجد شكاوى أو بلاغات' : 'لا توجد اقتراحات بعد'" text="ستظهر هنا رسائل المتطوعين المرتبطة بتجمعاتك." />
              }
            }
          }
        }
      </div>
    </section>
    <app-org-confirm-dialog [(open)]="dlg.open" [variant]="dlg.config().variant" [title]="dlg.config().title" [message]="dlg.config().message"
      [description]="dlg.config().description ?? ''" [confirmText]="dlg.config().confirmText" [cancelText]="dlg.config().cancelText ?? 'تراجع'"
      [busy]="dlg.busy()" (confirmed)="dlg.confirm()" />
  `,
})
export class OrgFeedbackSectionComponent implements OnInit {
  private reviewsApi = inject(ReviewsService);
  private feedbackApi = inject(FeedbackService);
  private notify = inject(NotifyService);
  private destroyRef = inject(DestroyRef);

  protected stars = [1, 2, 3, 4, 5];
  readonly dlg = new OrgConfirmState();
  tab = signal<Tab>('reviews');
  loading = signal(true);
  error = signal<string | null>(null);
  busy = signal<string | null>(null);
  expanded = signal<string | null>(null);

  reviews = signal<Review[]>([]);
  complaints = signal<Feedback[]>([]);
  suggestions = signal<Feedback[]>([]);
  private totals = signal({ reviews: 0, complaints: 0, suggestions: 0 });

  // RTL: the first option sits on the right (org-c-tabs)
  tabs = computed<SegmentOption<Tab>[]>(() => [
    { value: 'suggestions', label: 'اقتراحات المتطوعين', count: this.totals().suggestions },
    { value: 'complaints', label: 'الشكاوى والبلاغات', count: this.totals().complaints },
    { value: 'reviews', label: 'طلبات التقييم', count: this.totals().reviews },
  ]);
  feedbackList = computed(() => (this.tab() === 'complaints' ? this.complaints() : this.suggestions()));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    const limit = 50;
    forkJoin({
      reviews: this.reviewsApi.forOrganizer({ status: 'pending', limit }),
      complaints: this.feedbackApi.forOrganizer({ type: 'complaint', limit }),
      problems: this.feedbackApi.forOrganizer({ type: 'problem', limit }),
      suggestions: this.feedbackApi.forOrganizer({ type: 'suggestion', limit }),
    })
      .pipe(
        map(r => {
          const complaints = [...r.complaints.items, ...r.problems.items].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
          return {
            reviews: r.reviews.items,
            complaints,
            suggestions: r.suggestions.items,
            totals: {
              reviews: r.reviews.pagination?.total ?? r.reviews.items.length,
              complaints: (r.complaints.pagination?.total ?? r.complaints.items.length) + (r.problems.pagination?.total ?? r.problems.items.length),
              suggestions: r.suggestions.pagination?.total ?? r.suggestions.items.length,
            },
          };
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: d => {
          this.reviews.set(d.reviews);
          this.complaints.set(d.complaints);
          this.suggestions.set(d.suggestions);
          this.totals.set(d.totals);
          this.loading.set(false);
        },
        error: (e: AppError) => {
          this.error.set(e?.message || 'حدث خطأ غير متوقع');
          this.loading.set(false);
        },
      });
  }

  publish(r: Review): void {
    this.dlg.ask(
      {
        variant: 'publish',
        title: 'تأكيد نشر التقييم',
        message: 'هل أنت متأكد من نشر هذا التقييم؟',
        description: 'سيظهر بشكل علني على صفحة المشروع.',
        confirmText: 'نعم، نشر الآن',
        cancelText: 'إلغاء',
      },
      () => this.moderate(r, 'published', 'تم نشر التقييم'),
    );
  }

  reject(r: Review): void {
    this.dlg.ask(
      {
        variant: 'danger',
        title: 'رفض التقييم',
        message: 'هل تريدين رفض هذا التقييم؟',
        description: 'لن يظهر التقييم على صفحة التجمع.',
        confirmText: 'رفض التقييم',
      },
      () => this.moderate(r, 'rejected', 'تم رفض التقييم'),
    );
  }

  private moderate(r: Review, status: 'published' | 'rejected', done: string): Observable<unknown> {
    this.busy.set(r._id);
    return this.reviewsApi.setStatus(r._id, status).pipe(
      tap({
        next: () => {
          this.busy.set(null);
          this.reviews.update(list => list.filter(x => x._id !== r._id));
          this.totals.update(t => ({ ...t, reviews: Math.max(0, t.reviews - 1) }));
          this.notify.success(done);
        },
        error: (e: AppError) => {
          this.busy.set(null);
          this.notify.error(e, 'تعذر تحديث التقييم');
        },
      }),
    );
  }

  setStatus(f: Feedback, status: FeedbackStatus): void {
    this.busy.set(f._id);
    this.feedbackApi.setOrganizerStatus(f._id, status).subscribe({
      next: () => {
        this.busy.set(null);
        const patch = (list: Feedback[]) => list.map(x => (x._id === f._id ? { ...x, status } : x));
        this.complaints.update(patch);
        this.suggestions.update(patch);
        this.notify.success('تم تحديث الحالة');
      },
      error: (e: AppError) => {
        this.busy.set(null);
        this.notify.error(e, 'تعذر تحديث الحالة');
      },
    });
  }

  toggle(id: string): void {
    this.expanded.update(v => (v === id ? null : id));
  }

  nameOf(r: Review): string {
    return typeof r.user === 'object' && r.user ? r.user.name : 'متطوع';
  }
  avatarOf(r: Review): string | null {
    return typeof r.user === 'object' && r.user?.profilePicture?.url ? mediaUrl(r.user.profilePicture, '') : null;
  }
  meetupTitle(r: Review): string {
    return typeof r.meetup === 'object' && r.meetup ? r.meetup.title_ar || r.meetup.title_en || '' : '';
  }
  metaOf(f: Feedback): string {
    return `رسالة واردة من أحد المتطوعين • ${timeAgo(f.createdAt)}`;
  }
  meetupOf(f: Feedback): string {
    return typeof f.meetup === 'object' && f.meetup ? f.meetup.title_ar || f.meetup.title_en || '' : '';
  }
  againstOf(f: Feedback): string {
    return typeof f.against_user === 'object' && f.against_user ? f.against_user.name : '';
  }
  statusLabel(s: FeedbackStatus): string {
    return FEEDBACK_STATUS[s];
  }
}
