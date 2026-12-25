import { Component, OnInit, inject, signal } from '@angular/core';
import { AdminService, ArTextPipe, NotifyService, Pagination, UnregistrationFeedback, ar } from '../../../../libs';
import { DsEmptyStateComponent, DsPaginationComponent } from '../../../../libs/ui/design/display/display.components';
import { IconComponent } from '../../../../libs/ui/design/icons/icon.component';
import { ArDateFmtPipe, clockTime, gregorianDate } from '../../../../libs/utils/arabic-dates';
import {
  DASH_CARD, DashAvatarComponent, DashErrorComponent, DashExportMenuComponent, DashPageHeadComponent, DashSkeletonComponent,
} from '../../../shared/dash-ui.components';
import { exportRows } from '../../../shared/dash-utils';

@Component({
  selector: 'app-admin-feedbacks',
  standalone: true,
  imports: [ArTextPipe, ArDateFmtPipe, IconComponent, DsEmptyStateComponent, DsPaginationComponent, DashAvatarComponent, DashErrorComponent,
    DashExportMenuComponent, DashPageHeadComponent, DashSkeletonComponent],
  template: `
    <dash-page-head title="أسباب الانسحاب" subtitle="ملاحظات المتطوعين عند إلغاء تسجيلهم في التجمعات">
      <dash-export-menu [disabled]="!items().length" (export)="export($event)" />
    </dash-page-head>
    <div class="mt-5">
      @if (loading()) {
        <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">@for (i of [1, 2, 3, 4]; track i) { <dash-skel class="h-36" /> }</div>
      } @else if (error()) {
        <dash-error (retry)="load(page)" />
      } @else if (!items().length) {
        <div [class]="card"><app-ds-empty title="لا توجد ملاحظات" /></div>
      } @else {
        <ul class="grid grid-cols-1 gap-3 lg:grid-cols-2">
          @for (f of items(); track f._id) {
            <li [class]="card + ' p-4'">
              <div class="flex items-center gap-2.5">
                <dash-avatar [name]="f.user?.name || '؟'" [size]="36" gradient="#F5F0D8" class="!text-[#91843B]" />
                <div class="min-w-0 flex-1">
                  <p class="truncate text-[13px] font-bold leading-5 text-ink-dash">{{ f.user?.name || 'مستخدم محذوف' }}
                    @if (f.user?.email) { <span class="text-[11px] font-normal text-[#7A9E8A]" dir="ltr">· {{ f.user?.email }}</span> }
                  </p>
                  <p class="text-[11px] text-[#7A9E8A]">{{ f.createdAt | arDateFmt: 'gregorian' }} · {{ f.createdAt | arDateFmt: 'time' }}</p>
                </div>
              </div>
              <p class="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-primary-600">
                <app-icon name="users" [size]="13" />
                {{ f.meetup ? (f.meetup.title_ar | ar: f.meetup.title_en) : 'تجمع محذوف' }}
                @if (f.meetup?.date) { — {{ f.meetup?.date | arDateFmt: 'gregorian' }} }
              </p>
              <p class="mt-2 whitespace-pre-line rounded-[14px] border-[0.67px] border-[rgba(55,98,77,0.09)] bg-[#FAF9F4] p-3 text-[13px] leading-[25px] text-ink">{{ f.feedback }}</p>
            </li>
          }
        </ul>
        @if (pagination(); as p) {
          <app-ds-pagination class="mt-6 block" [page]="p.page" [totalPages]="p.total_pages" (pageChange)="load($event)" />
        }
      }
    </div>
  `,
})
export class AdminFeedbacksComponent implements OnInit {
  private admin = inject(AdminService);
  private notify = inject(NotifyService);
  readonly card = DASH_CARD;
  items = signal<UnregistrationFeedback[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);
  error = signal(false);
  page = 1;

  ngOnInit(): void {
    this.load(1);
  }

  load(page: number): void {
    this.page = page;
    this.loading.set(true);
    this.error.set(false);
    this.admin.unregistrationFeedbacks({ page, per_page: 15 }).subscribe({
      next: res => { this.items.set(res.items); this.pagination.set(res.pagination); this.loading.set(false); },
      error: err => { this.notify.error(err); this.error.set(true); this.loading.set(false); },
    });
  }

  export(kind: 'excel' | 'pdf'): void {
    exportRows(kind, 'أسباب الانسحاب', 'unregistration-feedbacks', this.items(), [
      { header: 'المتطوع', value: f => f.user?.name || 'مستخدم محذوف' },
      { header: 'البريد', value: f => f.user?.email },
      { header: 'التجمع', value: f => (f.meetup ? ar(f.meetup.title_ar, f.meetup.title_en) : 'تجمع محذوف') },
      { header: 'التاريخ', value: f => `${gregorianDate(f.createdAt)} ${clockTime(f.createdAt)}` },
      { header: 'السبب', value: f => f.feedback },
    ]);
  }
}
