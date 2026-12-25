import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Blog } from '../../../../libs/models/api.models';
import { BlogsService } from '../../../../libs/services/api/content.services';
import { SessionService } from '../../../../libs/services/session.service';
import { ConfirmService } from '../../../../libs/ui/confirm.service';
import { NotifyService } from '../../../../libs/ui/notify.service';
import { EmptyStateComponent, LoaderComponent } from '../../../../libs/ui/ui.components';
import { ArDatePipe, ArTextPipe, MediaPipe } from '../../../../libs/utils/format';
import { blogCover } from '../blogs/blogs.component';

@Component({
  selector: 'app-blog-details',
  standalone: true,
  imports: [RouterLink, LoaderComponent, EmptyStateComponent, ArTextPipe, ArDatePipe, MediaPipe],
  template: `
    <div class="mx-s md:mx-md lg:mx-l my-8 font-tajawal text-primary-800">
      @if (loading()) {
        <app-loader />
      } @else if (!blog()) {
        <app-empty-state icon="fa-newspaper" text="المقال غير موجود">
          <a routerLink="/blogs" class="px-6 py-2 rounded-xl bg-primary-800 text-white">كل المقالات</a>
        </app-empty-state>
      } @else {
        @let b = blog()!;
        <article class="max-w-4xl mx-auto">
          <nav class="text-sm text-primary-500 mb-6">
            <a routerLink="/blogs" class="hover:underline">المدونة</a> <i class="fas fa-chevron-left mx-2 text-xs"></i>
            <span>{{ b.title_ar | ar: b.title_en }}</span>
          </nav>
          <h1 class="text-3xl md:text-5xl font-bold leading-tight mb-4">{{ b.title_ar | ar: b.title_en }}</h1>
          <p class="text-primary-500 mb-6">@if (authorName()) {<span class="font-bold">{{ authorName() }}</span> · }{{ (b.date || b.createdAt) | arDate }}@if (b.hijri_date) { · {{ b.hijri_date }} }</p>
          @if (b.categories?.length) {
            <div class="flex flex-wrap gap-2 mb-6">
              @for (c of b.categories; track c) { <span class="px-3 py-1 rounded-full bg-primary-100 text-primary-700 text-sm">{{ c }}</span> }
            </div>
          }
          @if (canManage()) {
            <div class="flex gap-3 mb-6">
              <a [routerLink]="['/studio/blogs', b._id, 'edit']" class="px-4 py-2 rounded-xl border border-primary-700 text-primary-700 text-sm"><i class="fas fa-pen ms-1"></i>تعديل</a>
              <button type="button" (click)="remove()" class="px-4 py-2 rounded-xl border border-red-600 text-red-700 text-sm"><i class="fas fa-trash ms-1"></i>حذف</button>
            </div>
          }
          <img [src]="cover()" alt="" class="w-full max-h-[480px] object-cover rounded-3xl shadow-custom mb-8" />
          @if (b.excerpt_ar || b.excerpt_en) {
            <p class="text-xl md:text-2xl font-bold text-primary-700 leading-relaxed mb-6">{{ b.excerpt_ar | ar: b.excerpt_en }}</p>
          }
          <div class="text-lg md:text-xl leading-9 whitespace-pre-line">{{ b.content_ar | ar: b.content_en }}</div>

          @if (extraMedia().length) {
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-10">
              @for (a of extraMedia(); track $index) {
                @if (a.type === 'video') {
                  <video [src]="a | media" controls class="w-full rounded-2xl bg-black"></video>
                } @else {
                  <img [src]="a | media" alt="" class="w-full h-64 object-cover rounded-2xl" loading="lazy" />
                }
              }
            </div>
          }
          @if (safeLink()) {
            <a [href]="safeLink()" target="_blank" rel="noopener" class="inline-block mt-8 text-primary-600 font-bold hover:underline">
              المصدر / رابط ذو صلة <i class="fas fa-up-right-from-square text-sm"></i>
            </a>
          }
          <div class="mt-12 pt-6 border-t border-secondary-200 flex justify-between">
            <a routerLink="/blogs" class="text-primary-700 font-bold hover:underline"><i class="fas fa-arrow-right ms-1"></i> كل المقالات</a>
            <a routerLink="/meetups" class="text-primary-700 font-bold hover:underline">شارك في التجمعات <i class="fas fa-arrow-left"></i></a>
          </div>
        </article>
      }
    </div>`,
})
export class BlogDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private blogsService = inject(BlogsService);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);
  private destroyRef = inject(DestroyRef);
  private session = inject(SessionService);

  blog = signal<Blog | null>(null);
  loading = signal(true);

  authorName = computed(() => {
    const a = this.blog()?.author;
    return a && typeof a === 'object' ? a.name ?? '' : '';
  });
  /** Admins manage every article; content creators their own (or legacy ones without an author). */
  canManage = computed(() => {
    if (this.session.isAdmin()) return true;
    if (!this.session.hasRole('contentCreator')) return false;
    const a = this.blog()?.author;
    const authorId = a && typeof a === 'object' ? a._id : a;
    return !authorId || authorId === this.session.userId();
  });
  cover = computed(() => (this.blog() ? blogCover(this.blog()!) : ''));
  extraMedia = computed(() => {
    const b = this.blog();
    if (!b?.attachments?.length) return [];
    const coverUrl = b.thumbnail?.url;
    const list = b.attachments.filter(a => a.url && a.url !== coverUrl && (!a.type || a.type === 'image' || a.type === 'video'));
    // when there is no thumbnail the first image is already the cover
    return coverUrl ? list : list.filter(a => a !== b.attachments!.find(x => !x.type || x.type === 'image'));
  });
  /** only allow http(s) links to avoid javascript: urls */
  safeLink = computed(() => {
    const link = this.blog()?.link?.trim();
    return link && /^https?:\/\//i.test(link) ? link : null;
  });

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const id = params.get('id');
      if (!id) return;
      this.loading.set(true);
      this.blogsService.get(id).subscribe({
        next: b => { this.blog.set(b); this.loading.set(false); },
        error: () => { this.blog.set(null); this.loading.set(false); },
      });
    });
  }

  async remove(): Promise<void> {
    const b = this.blog();
    if (!b) return;
    if (!(await this.confirm.ask({ message: 'هل تريد حذف هذا المقال نهائياً؟', confirmText: 'حذف', danger: true }))) return;
    this.blogsService.remove(b._id).subscribe({
      next: () => {
        this.notify.success('تم حذف المقال');
        this.router.navigate(['/blogs']);
      },
      error: err => this.notify.error(err),
    });
  }
}
