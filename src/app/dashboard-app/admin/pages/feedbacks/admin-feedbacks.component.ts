import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AdminService, ArDatePipe, ArTextPipe, EmptyStateComponent, LoaderComponent, NotifyService, PageHeaderComponent,
  Pagination, PaginationComponent, UnregistrationFeedback,
} from '../../../../libs';

@Component({
  selector: 'app-admin-feedbacks',
  standalone: true,
  imports: [LoaderComponent, EmptyStateComponent, PaginationComponent, PageHeaderComponent, ArDatePipe, ArTextPipe],
  template: `
    <app-page-header title="أسباب الانسحاب" subtitle="ملاحظات المتطوعين عند إلغاء تسجيلهم في التجمعات" />
    <div class="bg-white rounded-3xl shadow-custom p-4 md:p-6">
      @if (loading()) {
        <app-loader />
      } @else if (!items().length) {
        <app-empty-state icon="fa-comment-dots" text="لا توجد ملاحظات" />
      } @else {
        <ul class="divide-y divide-secondary-100">
          @for (f of items(); track f._id) {
            <li class="py-4">
              <div class="flex flex-wrap justify-between gap-2 text-sm">
                <span class="font-bold text-primary-800">{{ f.user?.name || 'مستخدم محذوف' }}
                  @if (f.user?.email) { <span class="font-normal text-primary-500" dir="ltr">· {{ f.user?.email }}</span> }
                </span>
                <span class="text-primary-500">{{ f.createdAt | arDate: 'datetime' }}</span>
              </div>
              <p class="text-xs text-primary-600 mt-1"><i class="fas fa-people-group ms-1"></i>
                {{ f.meetup ? (f.meetup.title_ar | ar: f.meetup.title_en) : 'تجمع محذوف' }}
                @if (f.meetup?.date) { — {{ f.meetup?.date | arDate }} }
              </p>
              <p class="mt-2 text-primary-800 bg-secondary-50 rounded-xl p-3 whitespace-pre-line">{{ f.feedback }}</p>
            </li>
          }
        </ul>
        <app-pagination [pagination]="pagination()" (pageChange)="load($event)" />
      }
    </div>
  `,
})
export class AdminFeedbacksComponent implements OnInit {
  private admin = inject(AdminService);
  private notify = inject(NotifyService);
  items = signal<UnregistrationFeedback[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);

  ngOnInit(): void {
    this.load(1);
  }

  load(page: number): void {
    this.loading.set(true);
    this.admin.unregistrationFeedbacks({ page, per_page: 15 }).subscribe({
      next: res => { this.items.set(res.items); this.pagination.set(res.pagination); this.loading.set(false); },
      error: err => { this.notify.error(err); this.loading.set(false); },
    });
  }
}
