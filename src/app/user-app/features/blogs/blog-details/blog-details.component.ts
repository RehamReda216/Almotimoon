import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Blog } from '../../../../libs/models/api.models';
import { BlogsService } from '../../../../libs/services/api/content.services';
import { SessionService } from '../../../../libs/services/session.service';
import { ButtonComponent, ConfirmService, DsEmptyStateComponent, IconComponent, NotifyService, SkeletonComponent } from '../../../../libs/ui/design';
import { AppError } from '../../../../libs/utils/errors';
import { blogTitle } from '../blog-media';
import { BlogArticleComponent } from '../components/blog-article.component';

/** One article (linked from the list title, home and the admin blog list): the blogs-frame article, fully open. */
@Component({
  selector: 'app-blog-details',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent, IconComponent, DsEmptyStateComponent, SkeletonComponent, BlogArticleComponent],
  template: `
    <section class="mx-auto w-full max-w-content pb-10 pt-[44px] font-tajawal md:pt-10">
      <nav class="no-print mb-6 flex flex-wrap items-center justify-between gap-3 px-2.5 md:px-8 lg:px-[100px]" aria-label="مسار التنقل">
        <a routerLink="/blogs" class="ds-link inline-flex items-center gap-2 text-paragraph2 font-bold">
          <app-icon name="arrow-right" [size]="20" /> كل المقالات
        </a>
        @if (blog() && canManage()) {
          <div class="flex gap-3">
            <a appBtn="outline" size="sm" [routerLink]="['/studio/blogs', blog()!._id, 'edit']" class="gap-2"><app-icon name="pencil" [size]="18" /> تعديل</a>
            <button appBtn="danger-outline" size="sm" type="button" class="gap-2" [loading]="removing()" (click)="remove()"><app-icon name="trash" [size]="18" /> حذف</button>
          </div>
        }
      </nav>

      @if (loading()) {
        <div class="flex flex-col gap-8 md:px-8 lg:px-[100px]" aria-busy="true" aria-label="جاري تحميل المقال">
          <app-skeleton class="h-[289px] w-full md:h-[598px]" />
          <div class="flex flex-col gap-4 px-2.5 md:px-5">
            <app-skeleton shape="text" class="h-10 w-2/3" />
            @for (i of [1, 2, 3, 4]; track i) { <app-skeleton shape="text" class="h-8 w-full" /> }
          </div>
        </div>
      } @else if (!blog()) {
        <app-ds-empty [icon]="notFound() ? 'document' : 'exclamation-triangle'" [title]="notFound() ? 'المقال غير موجود' : 'تعذر تحميل المقال'" [text]="error() ?? ''">
          <a appBtn size="sm" routerLink="/blogs">كل المقالات</a>
          @if (!notFound()) { <button appBtn="outline" size="sm" type="button" (click)="load()">إعادة المحاولة</button> }
        </app-ds-empty>
      } @else {
        <app-blog-article [blog]="blog()!" [full]="true" />
      }
    </section>
  `,
})
export class BlogDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private blogsService = inject(BlogsService);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);
  private destroyRef = inject(DestroyRef);
  private session = inject(SessionService);
  private titleService = inject(Title);

  private id = '';
  blog = signal<Blog | null>(null);
  loading = signal(true);
  removing = signal(false);
  error = signal<string | null>(null);
  notFound = signal(false);

  /** Admins manage every article; content creators their own (or legacy ones without an author). */
  canManage = computed(() => {
    if (this.session.isAdmin()) return true;
    if (!this.session.hasRole('contentCreator')) return false;
    const a = this.blog()?.author;
    const authorId = a && typeof a === 'object' ? a._id : a;
    return !authorId || authorId === this.session.userId();
  });

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      this.id = params.get('id') ?? '';
      this.load();
    });
  }

  load(): void {
    if (!this.id) return;
    this.loading.set(true);
    this.error.set(null);
    this.notFound.set(false);
    this.blogsService.get(this.id).subscribe({
      next: b => {
        this.blog.set(b);
        this.loading.set(false);
        const t = blogTitle(b);
        if (t) this.titleService.setTitle(`${t} | المطعمون`);
      },
      error: (err: AppError) => {
        this.blog.set(null);
        this.notFound.set(err?.status === 404 || err?.status === 400);
        this.error.set(this.notFound() ? 'ربما حُذف المقال أو أن الرابط غير صحيح.' : err?.message || null);
        this.loading.set(false);
      },
    });
  }

  async remove(): Promise<void> {
    const b = this.blog();
    if (!b) return;
    const ok = await this.confirm.ask({
      title: 'حذف المقال',
      message: 'هل تريد حذف هذا المقال نهائيًا؟',
      confirmText: 'حذف',
      cancelText: 'تراجع',
      danger: true,
    });
    if (!ok) return;
    this.removing.set(true);
    this.blogsService.remove(b._id).subscribe({
      next: () => {
        this.notify.success('تم حذف المقال');
        this.router.navigate(['/blogs']);
      },
      error: err => {
        this.removing.set(false);
        this.notify.error(err);
      },
    });
  }
}
