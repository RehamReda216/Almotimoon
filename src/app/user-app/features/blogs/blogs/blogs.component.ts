import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Blog, Pagination } from '../../../../libs/models/api.models';
import { BlogsService } from '../../../../libs/services/api/content.services';
import { SessionService } from '../../../../libs/services/session.service';
import { NotifyService } from '../../../../libs/ui/notify.service';
import { EmptyStateComponent, LoaderComponent, PaginationComponent } from '../../../../libs/ui/ui.components';
import { ArDatePipe, ArTextPipe, mediaUrl } from '../../../../libs/utils/format';

export function blogCover(blog: Blog, fallback = 'assets/blog_page/blog2.png'): string {
  const image = blog.thumbnail?.url ? blog.thumbnail : blog.attachments?.find(a => !a.type || a.type === 'image');
  return mediaUrl(image, fallback);
}

@Component({
  selector: 'app-blogs',
  standalone: true,
  imports: [RouterLink, LoaderComponent, EmptyStateComponent, PaginationComponent, ArTextPipe, ArDatePipe],
  templateUrl: './blogs.component.html',
})
export class BlogsComponent implements OnInit {
  private blogsService = inject(BlogsService);
  private notify = inject(NotifyService);
  session = inject(SessionService);

  blogs = signal<Blog[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);
  canWrite = computed(() => this.session.hasRole('contentCreator', 'admin'));
  featured = computed(() => (this.pagination()?.page ?? 1) === 1 ? this.blogs()[0] ?? null : null);
  rest = computed(() => (this.featured() ? this.blogs().slice(1) : this.blogs()));
  cover = blogCover;

  ngOnInit(): void {
    this.load(1);
  }

  load(page: number): void {
    this.loading.set(true);
    this.blogsService.list({ page, per_page: 9 }).subscribe({
      next: res => {
        this.blogs.set(res.items);
        this.pagination.set(res.pagination);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.notify.error(err);
      },
    });
  }

  changePage(page: number): void {
    this.load(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
