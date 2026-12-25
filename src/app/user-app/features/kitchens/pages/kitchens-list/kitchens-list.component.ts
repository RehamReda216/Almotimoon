import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { Kitchen, Pagination } from '../../../../../libs/models/api.models';
import { KitchensService } from '../../../../../libs/services/api/content.services';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import { EmptyStateComponent, LoaderComponent, PaginationComponent } from '../../../../../libs/ui/ui.components';
import { ArNumberPipe, ArTextPipe, MediaPipe } from '../../../../../libs/utils/format';

@Component({
  selector: 'app-kitchens-list',
  standalone: true,
  imports: [RouterLink, FormsModule, LoaderComponent, EmptyStateComponent, PaginationComponent, MediaPipe, ArTextPipe, ArNumberPipe],
  template: `
    <div class="mx-s md:mx-md lg:mx-l my-8 font-tajawal text-primary-800">
      <div class="text-center mb-10">
        <h1 class="text-3xl md:text-5xl font-bold mb-3">المطاعم والمطابخ الشريكة</h1>
        <p class="text-primary-600 text-lg">شركاء الخير الذين يحضّرون الوجبات بنفس الجودة التي يقدمونها لعائلاتهم</p>
      </div>

      <div class="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center mb-8">
        <div class="relative w-full md:w-80">
          <i class="fas fa-location-dot absolute top-1/2 -translate-y-1/2 right-4 text-primary-400"></i>
          <input type="search" [(ngModel)]="city" (ngModelChange)="city$.next($event)" placeholder="ابحث باسم المطبخ أو المدينة..."
            class="w-full rounded-2xl border border-secondary-300 bg-white py-3 pr-11 pl-4 focus:border-primary-600 focus:ring-0" />
        </div>
        <a routerLink="/auth/kitchen/register" class="text-primary-700 font-bold hover:underline">
          <i class="fas fa-plus-circle ms-1"></i> هل تملك مطعماً أو مطبخاً؟ انضم إلينا
        </a>
      </div>

      @if (loading()) {
        <app-loader />
      } @else {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          @for (k of kitchens(); track k._id) {
            <a [routerLink]="['/kitchens', k._id]" class="group bg-secondary-50 rounded-3xl shadow-custom overflow-hidden hover:-translate-y-1 transition-transform">
              <div class="h-36 bg-primary-200 bg-cover bg-center"
                [style.background-image]="k.coverImage?.url ? 'url(&quot;' + (k.coverImage | media) + '&quot;)' : null"></div>
              <div class="px-5 pb-5 -mt-10">
                <img [src]="k.profilePicture | media: 'assets/img/icons/Heart logo.png'" alt=""
                  class="w-20 h-20 rounded-full object-cover bg-white border-4 border-secondary-50 shadow" />
                <h2 class="text-xl font-bold mt-2">{{ k.name_ar | ar: k.name_en }}</h2>
                @if (k.location?.city) {
                  <p class="text-sm text-primary-600 mt-1"><i class="fas fa-location-dot ms-1"></i>{{ k.location?.city }}</p>
                }
                @if (k.description_ar || k.description_en) {
                  <p class="text-sm text-primary-700 mt-3 line-clamp-2">{{ k.description_ar | ar: k.description_en }}</p>
                }
                <div class="flex justify-between items-center mt-4 text-sm">
                  <span class="text-primary-500"><i class="fas fa-bag-shopping ms-1"></i>{{ (k.total_orders ?? 0) | arNumber }} طلب</span>
                  <span class="font-bold text-primary-600 group-hover:text-primary-800">عرض الوجبات <i class="fas fa-arrow-left"></i></span>
                </div>
              </div>
            </a>
          } @empty {
            <div class="sm:col-span-2 lg:col-span-3">
              <app-empty-state icon="fa-store" [text]="city ? 'لا توجد نتائج مطابقة' : 'لا توجد مطابخ شريكة بعد'" />
            </div>
          }
        </div>
        <app-pagination [pagination]="pagination()" (pageChange)="load($event)" />
      }
    </div>`,
})
export class KitchensListComponent implements OnInit {
  private kitchensService = inject(KitchensService);
  private notify = inject(NotifyService);
  private destroyRef = inject(DestroyRef);

  kitchens = signal<Kitchen[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);
  city = '';
  city$ = new Subject<string>();

  ngOnInit(): void {
    this.city$.pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load(1));
    this.load(1);
  }

  load(page: number): void {
    this.loading.set(true);
    this.kitchensService.list({ page, per_page: 12, q: this.city.trim() || undefined }).subscribe({
      next: res => {
        this.kitchens.set(res.items);
        this.pagination.set(res.pagination);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.notify.error(err);
      },
    });
  }
}
