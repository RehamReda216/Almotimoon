import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { Kitchen, Pagination } from '../../../../../libs/models/api.models';
import { KitchensService } from '../../../../../libs/services/api/content.services';
import {
  AvatarComponent, ButtonComponent, DsEmptyStateComponent, DsPaginationComponent, IconComponent, SkeletonComponent,
  TextFieldComponent,
} from '../../../../../libs/ui/design';
import { ar, mediaUrl } from '../../../../../libs/utils/format';

/** /kitchens — partner kitchens, restyled with the UI kit (no Figma frame). */
@Component({
  selector: 'app-kitchens-list',
  standalone: true,
  imports: [
    RouterLink, FormsModule, IconComponent, ButtonComponent, AvatarComponent, SkeletonComponent, DsEmptyStateComponent,
    DsPaginationComponent, TextFieldComponent,
  ],
  template: `
    <div class="container-content px-4 pb-24 pt-10 font-tajawal text-primary-700 lg:px-0 lg:pt-[62px]">
      <header class="text-center">
        <h1 class="text-[28.8px] font-bold leading-[43px] text-primary-600 md:text-[40px] md:leading-[60px] lg:text-[48px] lg:leading-[72px]">المطاعم والمطابخ الشريكة</h1>
        <p class="mx-auto max-w-[760px] pt-2 text-[18px] font-bold leading-[29px] text-ink md:text-[22px] md:leading-9">
          شركاء الخير الذين يحضّرون الوجبات بنفس الجودة التي يقدمونها لعائلاتهم
        </p>
      </header>

      <div class="flex flex-col items-stretch justify-between gap-4 pt-10 md:flex-row md:items-end">
        <app-text-field class="w-full md:w-[380px]" type="search" icon="search" label="ابحث عن مطبخ" placeholder="اسم المطبخ أو المدينة..."
          [ngModel]="q()" (ngModelChange)="search$.next($event)" />
        <a appBtn="soft" size="md" routerLink="/auth/kitchen/register" class="!text-[14px]">
          <app-icon name="plus" [size]="18" /> هل تملك مطعمًا أو مطبخًا؟ انضم إلينا
        </a>
      </div>

      <div class="pt-8">
        @if (loading()) {
          <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="جاري التحميل">
            @for (i of [1, 2, 3]; track i) { <app-skeleton class="h-[330px] !rounded-3xl" /> }
          </div>
        } @else if (error()) {
          <app-ds-empty title="تعذر تحميل المطابخ" text="حدث خطأ أثناء التحميل، حاول مرة أخرى.">
            <button appBtn size="md" (click)="load(page())">إعادة المحاولة</button>
          </app-ds-empty>
        } @else {
          <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            @for (k of kitchens(); track k._id) {
              <a [routerLink]="['/kitchens', k._id]"
                class="group flex flex-col overflow-hidden rounded-3xl border-[0.67px] border-primary-700/[.14] bg-page shadow-[inset_0_3px_3px_rgba(55,98,77,0.08),0_10px_24px_rgba(55,98,77,0.14)] transition duration-300 hover:-translate-y-1">
                <div class="relative h-[150px] shrink-0 overflow-hidden bg-primary-200">
                  @if (k.coverImage?.url) {
                    <img [src]="media(k.coverImage)" alt="" class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                  } @else {
                    <div class="h-full w-full bg-brand"></div>
                  }
                </div>
                <div class="flex flex-1 flex-col px-5 pb-5">
                  <app-avatar class="-mt-10" [src]="k.profilePicture?.url ? media(k.profilePicture) : null" [name]="name(k)" [size]="80" ring="page" />
                  <h2 class="pt-2 text-[22px] font-bold leading-8 text-primary-700">{{ name(k) }}</h2>
                  @if (k.location?.city || k.location?.address) {
                    <p class="flex items-center gap-1.5 pt-1 text-[14px] font-medium text-primary-600">
                      <app-icon name="info-location" [size]="18" /> {{ place(k) }}
                    </p>
                  }
                  @if (k.description_ar || k.description_en) {
                    <p class="line-clamp-2 pt-3 text-[14px] leading-6 text-primary-700">{{ k.description_ar || k.description_en }}</p>
                  }
                  <div class="mt-auto flex items-center justify-between gap-2 pt-4 text-[14px]">
                    <span class="rounded-full bg-primary-50 px-3 py-1 font-medium text-primary-600">{{ (k.total_orders ?? 0).toLocaleString('en-US') }} طلب</span>
                    <span class="flex items-center gap-1 font-bold text-primary-600 group-hover:text-primary-700">عرض الوجبات <app-icon name="chevron-left" [size]="16" /></span>
                  </div>
                </div>
              </a>
            } @empty {
              <div class="sm:col-span-2 lg:col-span-3">
                <app-ds-empty [title]="q() ? 'لا توجد نتائج مطابقة' : 'لا توجد مطابخ شريكة بعد'"
                  [text]="q() ? 'جرّب اسمًا أو مدينة أخرى.' : 'سنضيف شركاء الخير هنا قريبًا.'" />
              </div>
            }
          </div>
          @if ((pagination()?.total_pages ?? 1) > 1) {
            <app-ds-pagination class="pt-8" [page]="page()" [totalPages]="pagination()?.total_pages ?? 1" (pageChange)="load($event)" />
          }
        }
      </div>
    </div>`,
})
export class KitchensListComponent implements OnInit {
  private kitchensService = inject(KitchensService);
  private destroyRef = inject(DestroyRef);

  kitchens = signal<Kitchen[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);
  error = signal(false);
  page = signal(1);
  q = signal('');
  search$ = new Subject<string>();

  ngOnInit(): void {
    this.search$.pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef)).subscribe(v => {
      this.q.set((v ?? '').trim());
      this.load(1);
    });
    this.load(1);
  }

  load(page: number): void {
    this.loading.set(true);
    this.error.set(false);
    this.page.set(page);
    this.kitchensService.list({ page, limit: 12, q: this.q() || undefined }).subscribe({
      next: res => {
        this.kitchens.set(res.items);
        this.pagination.set(res.pagination);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }

  name(k: Kitchen): string {
    return ar(k.name_ar, k.name_en);
  }
  place(k: Kitchen): string {
    return [k.location?.address, k.location?.city].filter(Boolean).join(' - ');
  }
  media(ref: Kitchen['coverImage']): string {
    return mediaUrl(ref);
  }
}
