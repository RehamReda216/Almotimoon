import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { Meal, Pagination } from '../../../../libs/models/api.models';
import { MealsService } from '../../../../libs/services/api/content.services';
import { SessionService } from '../../../../libs/services/session.service';
import { NotifyService } from '../../../../libs/ui/notify.service';
import { EmptyStateComponent, LoaderComponent, PaginationComponent } from '../../../../libs/ui/ui.components';
import { MealCardComponent } from '../../../shared/components/meal-card/meal-card.component';

@Component({
  selector: 'app-meals-page',
  standalone: true,
  imports: [MealCardComponent, FormsModule, RouterLink, LoaderComponent, EmptyStateComponent, PaginationComponent],
  templateUrl: './meals.component.html',
  styleUrl: './meals.component.css',
})
export class MealsPageComponent implements OnInit {
  private mealsService = inject(MealsService);
  private notify = inject(NotifyService);
  private destroyRef = inject(DestroyRef);
  session = inject(SessionService);

  meals = signal<Meal[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);
  search = '';
  category = signal<string | null>(null);
  categories = signal<string[]>([]);
  page = 1;

  private search$ = new Subject<string>();

  infoData = [
    {
      id: 1,
      headline: 'كيف تعمل المنصة؟',
      img_url: 'assets/meals-page/location-img.png',
      sentences: [
        'اختر وجبة من مطعم أو مطبخ شريك',
        'احجزها عبر المنصة وانتظر موافقة المطبخ',
        'استلمها وادفع للمطعم مباشرة',
        'وزّعها على من يحتاجها بكرامة',
      ],
    },
    {
      id: 2,
      headline: 'أثر تبرعك',
      img_url: 'assets/meals-page/volunteer-img.png',
      sentences: [
        '4 وجبات تُغني أُسرة عن الجوع',
        'وجبة ساخنة تساعد طفلاً على الحياة',
        'سقي ماء يحافظ على كرامة إنسان',
        'إطعام أطفال يبنون مستقبل الغد',
      ],
    },
  ];

  ngOnInit(): void {
    this.search$
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load(1));
    this.mealsService.categories().subscribe({ next: cats => this.categories.set(cats.slice(0, 24)), error: () => {} });
    this.load(1);
  }

  onSearch(value: string): void {
    this.search$.next(value.trim());
  }

  selectCategory(cat: string | null): void {
    this.category.set(this.category() === cat ? null : cat);
    this.load(1);
  }

  load(page: number): void {
    this.page = page;
    this.loading.set(true);
    this.mealsService
      .list({ page, per_page: 12, q: this.search.trim() || undefined, category: this.category() ?? undefined })
      .subscribe({
        next: res => {
          this.meals.set(res.items);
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
    document.getElementById('meals-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  scrollToGrid(): void {
    document.getElementById('meals-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
