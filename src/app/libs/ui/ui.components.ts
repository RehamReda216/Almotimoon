import { Component, EventEmitter, Input, Output, computed, input, output } from '@angular/core';
import { NgClass } from '@angular/common';
import { Pagination } from '../models/api.models';

/** Spinner. <app-loader /> or <app-loader size="sm" /> */
@Component({
  selector: 'app-loader',
  standalone: true,
  template: `
    <div class="flex justify-center items-center" [class.py-16]="size() !== 'sm'" role="status" aria-label="جاري التحميل">
      <span class="inline-block rounded-full border-primary-200 border-t-primary-700 animate-spin"
        [class.w-10]="size() !== 'sm'" [class.h-10]="size() !== 'sm'" [class.border-4]="size() !== 'sm'"
        [class.w-5]="size() === 'sm'" [class.h-5]="size() === 'sm'" [class.border-2]="size() === 'sm'"></span>
    </div>`,
})
export class LoaderComponent {
  size = input<'sm' | 'md'>('md');
}

/** Empty / error state. <app-empty-state icon="fa-utensils" text="لا توجد وجبات" /> */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="flex flex-col items-center justify-center gap-3 py-14 text-center text-primary-700">
      <i class="fas {{ icon() }} text-4xl text-primary-300"></i>
      <p class="text-lg font-medium">{{ text() }}</p>
      <ng-content />
    </div>`,
})
export class EmptyStateComponent {
  icon = input('fa-box-open');
  text = input('لا توجد بيانات');
}

/** <app-pagination [pagination]="p" (pageChange)="load($event)" /> — hidden when there is one page. */
@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [NgClass],
  template: `
    @if (pagination(); as p) {
      @if (p.total_pages > 1) {
        <nav class="flex items-center justify-center gap-2 my-8" aria-label="الصفحات">
          <button type="button" class="px-3 py-2 rounded-lg border border-primary-300 text-primary-700 disabled:opacity-40"
            [disabled]="!p.has_prev_page" (click)="pageChange.emit(p.page - 1)" aria-label="السابق">
            <i class="fas fa-chevron-right"></i>
          </button>
          @for (n of pages(); track n) {
            <button type="button" class="min-w-10 px-3 py-2 rounded-lg border"
              [ngClass]="n === p.page ? 'bg-primary-700 text-white border-primary-700' : 'border-primary-300 text-primary-700 hover:bg-primary-50'"
              (click)="n !== p.page && pageChange.emit(n)">{{ n }}</button>
          }
          <button type="button" class="px-3 py-2 rounded-lg border border-primary-300 text-primary-700 disabled:opacity-40"
            [disabled]="!p.has_next_page" (click)="pageChange.emit(p.page + 1)" aria-label="التالي">
            <i class="fas fa-chevron-left"></i>
          </button>
        </nav>
      }
    }`,
})
export class PaginationComponent {
  pagination = input<Pagination | null>(null);
  pageChange = output<number>();
  pages = computed(() => {
    const p = this.pagination();
    if (!p) return [];
    const start = Math.max(1, p.page - 2);
    const end = Math.min(p.total_pages, start + 4);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  });
}

/**
 * Modal dialog.
 * <app-modal [open]="show()" title="..." (closed)="show.set(false)"> ...content... </app-modal>
 */
@Component({
  selector: 'app-modal',
  standalone: true,
  template: `
    @if (open) {
      <div class="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 p-4" (click)="closed.emit()">
        <div class="bg-secondary-50 w-full rounded-3xl shadow-custom max-h-[90vh] overflow-y-auto"
          [class.max-w-lg]="size === 'md'" [class.max-w-3xl]="size === 'lg'"
          role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="flex items-center justify-between px-6 py-4 border-b border-secondary-200">
            <h2 class="text-xl font-bold text-primary-800">{{ title }}</h2>
            <button type="button" class="text-primary-700 text-xl px-2" (click)="closed.emit()" aria-label="إغلاق">
              <i class="fas fa-times"></i>
            </button>
          </div>
          <div class="p-6"><ng-content /></div>
        </div>
      </div>
    }`,
})
export class ModalComponent {
  @Input() open = false;
  @Input() title = '';
  @Input() size: 'md' | 'lg' = 'md';
  @Output() closed = new EventEmitter<void>();
}

/** Page heading used by dashboards. */
@Component({
  selector: 'app-page-header',
  standalone: true,
  template: `
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
      <div>
        <h1 class="text-3xl font-bold text-primary-800">{{ title() }}</h1>
        @if (subtitle()) { <p class="text-primary-600 mt-1">{{ subtitle() }}</p> }
      </div>
      <div class="flex flex-wrap gap-2"><ng-content /></div>
    </div>`,
})
export class PageHeaderComponent {
  title = input.required<string>();
  subtitle = input<string>('');
}

/** Small coloured pill. <app-badge [classes]="..." [text]="..." /> */
@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [NgClass],
  template: `<span class="inline-block px-3 py-1 rounded-full text-sm font-bold whitespace-nowrap" [ngClass]="classes()">{{ text() }}</span>`,
})
export class BadgeComponent {
  text = input.required<string>();
  classes = input<string>('bg-primary-100 text-primary-800');
}

export const UI_COMPONENTS = [
  LoaderComponent, EmptyStateComponent, PaginationComponent, ModalComponent, PageHeaderComponent, BadgeComponent,
] as const;
