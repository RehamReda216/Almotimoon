import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ArDatePipe, ArTextPipe, Blog, BlogsService, ConfirmService, EmptyStateComponent, LoaderComponent, MediaPipe,
  NotifyService, PageHeaderComponent, Pagination, PaginationComponent, ar,
} from '../../../../libs';

@Component({
  selector: 'app-admin-blogs',
  standalone: true,
  imports: [RouterLink, LoaderComponent, EmptyStateComponent, PaginationComponent, PageHeaderComponent, ArDatePipe, ArTextPipe, MediaPipe],
  template: `
    <app-page-header title="المدونة" subtitle="مقالات وقصص المطعمون">
      <a routerLink="/studio/blogs/new" class="px-4 py-2 rounded-xl bg-primary-800 text-white font-bold"><i class="fas fa-plus ms-1"></i> مقال جديد</a>
    </app-page-header>
    <div class="bg-white rounded-3xl shadow-custom p-4 md:p-6">
      @if (loading()) {
        <app-loader />
      } @else if (!blogs().length) {
        <app-empty-state icon="fa-newspaper" text="لا توجد مقالات بعد" />
      } @else {
        <ul class="divide-y divide-secondary-100">
          @for (b of blogs(); track b._id) {
            <li class="py-4 flex flex-col sm:flex-row gap-4 sm:items-center">
              <img [src]="b.thumbnail | media" alt="" class="w-full sm:w-28 h-40 sm:h-20 rounded-2xl object-cover bg-secondary-100" />
              <div class="flex-1 min-w-0">
                <a [routerLink]="['/blogs', b._id]" class="font-bold text-primary-800 hover:underline">{{ b.title_ar | ar: b.title_en }}</a>
                <p class="text-sm text-primary-600 line-clamp-2">{{ b.excerpt_ar | ar: b.excerpt_en }}</p>
                <p class="text-xs text-primary-500 mt-1">{{ (b.date || b.createdAt) | arDate }}</p>
              </div>
              <div class="flex gap-2">
                <a [routerLink]="['/studio/blogs', b._id, 'edit']" class="px-3 py-1.5 rounded-lg border border-primary-700 text-primary-700"><i class="fas fa-pen ms-1"></i> تعديل</a>
                <button type="button" (click)="remove(b)" class="px-3 py-1.5 rounded-lg border border-red-600 text-red-700"><i class="fas fa-trash ms-1"></i> حذف</button>
              </div>
            </li>
          }
        </ul>
        <app-pagination [pagination]="pagination()" (pageChange)="load($event)" />
      }
    </div>
  `,
})
export class AdminBlogsComponent implements OnInit {
  private blogsService = inject(BlogsService);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);

  blogs = signal<Blog[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);
  page = 1;

  ngOnInit(): void {
    this.load();
  }

  load(page = this.page): void {
    this.page = page;
    this.loading.set(true);
    this.blogsService.list({ page, per_page: 10 }).subscribe({
      next: res => { this.blogs.set(res.items); this.pagination.set(res.pagination); this.loading.set(false); },
      error: err => { this.notify.error(err); this.loading.set(false); },
    });
  }

  async remove(b: Blog): Promise<void> {
    const ok = await this.confirm.ask({ message: `حذف المقال "${ar(b.title_ar, b.title_en)}"؟`, confirmText: 'حذف', danger: true });
    if (!ok) return;
    this.blogsService.remove(b._id).subscribe({
      next: () => { this.notify.success('تم حذف المقال'); this.load(); },
      error: err => this.notify.error(err),
    });
  }
}
