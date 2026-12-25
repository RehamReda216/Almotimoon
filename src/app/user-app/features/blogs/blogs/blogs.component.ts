import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Blog, Pagination } from '../../../../libs/models/api.models';
import { BlogsService } from '../../../../libs/services/api/content.services';
import { SessionService } from '../../../../libs/services/session.service';
import { ButtonComponent, DsEmptyStateComponent, DsPaginationComponent, IconComponent, SkeletonComponent } from '../../../../libs/ui/design';
import { AppError } from '../../../../libs/utils/errors';
import { BlogArticleComponent } from '../components/blog-article.component';

/** المدونة (Figma blogs / blogs-tablet / blogs-mobile): articles one under another, split by a green rule on desktop. */
@Component({
  selector: 'app-blogs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent, IconComponent, DsEmptyStateComponent, DsPaginationComponent, SkeletonComponent, BlogArticleComponent],
  templateUrl: './blogs.component.html',
})
export class BlogsComponent implements OnInit {
  private blogsService = inject(BlogsService);
  private session = inject(SessionService);

  readonly perPage = 5;
  blogs = signal<Blog[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);
  canWrite = computed(() => this.session.hasRole('contentCreator', 'admin'));

  ngOnInit(): void {
    this.load(1);
  }

  load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.blogsService.list({ page, per_page: this.perPage }).subscribe({
      next: res => {
        this.blogs.set(res.items);
        this.pagination.set(res.pagination);
        this.loading.set(false);
      },
      error: (err: AppError) => {
        this.error.set(err?.message || 'تعذر تحميل المقالات');
        this.loading.set(false);
      },
    });
  }

  changePage(page: number): void {
    this.load(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
