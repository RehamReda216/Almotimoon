import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ArDatePipe, ArTextPipe, ConfirmService, EmptyStateComponent, LoaderComponent, Meetup, MeetupsService,
  NotifyService, PageHeaderComponent, Pagination, PaginationComponent, ar,
} from '../../../../libs';

type When = 'upcoming' | 'past' | '';

@Component({
  selector: 'app-admin-meetups',
  standalone: true,
  imports: [RouterLink, LoaderComponent, EmptyStateComponent, PaginationComponent, PageHeaderComponent, ArDatePipe, ArTextPipe],
  template: `
    <app-page-header title="التجمعات" subtitle="كل التجمعات على المنصة">
      <a routerLink="/organizer/meetups/new" class="px-4 py-2 rounded-xl bg-primary-800 text-white font-bold"><i class="fas fa-plus ms-1"></i> تجمع جديد</a>
    </app-page-header>
    <div class="bg-white rounded-3xl shadow-custom p-4 md:p-6">
      <div class="flex flex-wrap gap-2 mb-4">
        @for (t of tabs; track t.value) {
          <button type="button" (click)="setTab(t.value)" class="px-4 py-2 rounded-xl border font-bold"
            [class.bg-primary-800]="when() === t.value" [class.text-white]="when() === t.value" [class.border-primary-800]="when() === t.value"
            [class.border-secondary-300]="when() !== t.value" [class.text-primary-700]="when() !== t.value">{{ t.label }}</button>
        }
      </div>
      @if (loading()) {
        <app-loader />
      } @else if (!meetups().length) {
        <app-empty-state icon="fa-people-group" text="لا توجد تجمعات" />
      } @else {
        <div class="overflow-x-auto">
          <table class="w-full min-w-[800px] text-right text-sm">
            <thead class="text-primary-600 border-b border-secondary-200">
              <tr><th class="py-3 px-2">العنوان</th><th class="py-3 px-2">المنظم</th><th class="py-3 px-2">الموعد</th><th class="py-3 px-2">المدينة</th><th class="py-3 px-2">المتطوعون</th><th class="py-3 px-2"></th></tr>
            </thead>
            <tbody class="divide-y divide-secondary-100">
              @for (m of meetups(); track m._id) {
                <tr class="hover:bg-secondary-50">
                  <td class="py-3 px-2 font-bold text-primary-800"><a [routerLink]="['/meetups', m._id]" class="hover:underline">{{ m.title_ar | ar: m.title_en }}</a></td>
                  <td class="py-3 px-2">{{ ownerName(m) }}</td>
                  <td class="py-3 px-2 whitespace-nowrap">{{ m.date | arDate: 'datetime' }}</td>
                  <td class="py-3 px-2">{{ m.city_ar | ar: m.city_en }}</td>
                  <td class="py-3 px-2">{{ m.number_of_attendees ?? 0 }}{{ m.number_of_needed_attendees ? ' / ' + m.number_of_needed_attendees : '' }}</td>
                  <td class="py-3 px-2 whitespace-nowrap">
                    <a [routerLink]="['/organizer/meetups', m._id, 'attendees']" class="px-2 py-1 text-primary-700 hover:underline" title="المتطوعون"><i class="fas fa-users"></i></a>
                    <a [routerLink]="['/organizer/meetups', m._id, 'edit']" class="px-2 py-1 text-primary-700 hover:underline" title="تعديل"><i class="fas fa-pen"></i></a>
                    <button type="button" (click)="remove(m)" class="px-2 py-1 text-red-700" title="حذف"><i class="fas fa-trash"></i></button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [pagination]="pagination()" (pageChange)="load($event)" />
      }
    </div>
  `,
})
export class AdminMeetupsComponent implements OnInit {
  private meetupsService = inject(MeetupsService);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);

  readonly tabs: { value: When; label: string }[] = [
    { value: 'upcoming', label: 'القادمة' },
    { value: 'past', label: 'السابقة' },
    { value: '', label: 'الكل' },
  ];
  when = signal<When>('upcoming');
  meetups = signal<Meetup[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);
  page = 1;

  ngOnInit(): void {
    this.load();
  }

  setTab(w: When): void {
    this.when.set(w);
    this.load(1);
  }

  load(page = this.page): void {
    this.page = page;
    this.loading.set(true);
    this.meetupsService.list({ page, per_page: 15, when: this.when() }).subscribe({
      next: res => { this.meetups.set(res.items); this.pagination.set(res.pagination); this.loading.set(false); },
      error: err => { this.notify.error(err); this.loading.set(false); },
    });
  }

  ownerName(m: Meetup): string {
    return typeof m.owner === 'object' && m.owner ? m.owner.name : '—';
  }

  async remove(m: Meetup): Promise<void> {
    const ok = await this.confirm.ask({ message: `حذف تجمع "${ar(m.title_ar, m.title_en)}"؟ سيتم إلغاء تسجيل كل المتطوعين.`, confirmText: 'حذف', danger: true });
    if (!ok) return;
    this.meetupsService.remove(m._id).subscribe({
      next: () => { this.notify.success('تم حذف التجمع'); this.load(); },
      error: err => this.notify.error(err),
    });
  }
}
