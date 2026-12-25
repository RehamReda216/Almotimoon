import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meal } from '../../../../libs/models/api.models';
import { MealsService } from '../../../../libs/services/api/content.services';
import { SessionService } from '../../../../libs/services/session.service';
import { ButtonComponent, DsEmptyStateComponent, IconComponent, SkeletonComponent } from '../../../../libs/ui/design';
import { MealCardComponent } from '../../../shared/components/meal-card/meal-card.component';

/** /meals (Figma meals, meals-tablet, meals-mobile). */
@Component({
  selector: 'app-meals-page',
  standalone: true,
  imports: [RouterLink, MealCardComponent, ButtonComponent, IconComponent, SkeletonComponent, DsEmptyStateComponent],
  templateUrl: './meals.component.html',
})
export class MealsPageComponent implements OnInit {
  private mealsApi = inject(MealsService);
  private destroyRef = inject(DestroyRef);
  session = inject(SessionService);

  meals = signal<Meal[]>([]);
  loading = signal(true);
  error = signal(false);
  page = signal(0);
  /** cards per slide: 6 desktop (3×2), 4 tablet (2×2), 1 mobile */
  perView = signal(6);

  pages = computed(() => {
    const per = this.perView();
    const list = this.meals();
    const out: Meal[][] = [];
    for (let i = 0; i < list.length; i += per) out.push(list.slice(i, i + per));
    return out;
  });
  current = computed(() => this.pages()[Math.min(this.page(), Math.max(0, this.pages().length - 1))] ?? []);

  readonly places = ['الاسكندرية- المنشية', 'الاسكندرية- سيدي جابر', 'المعادي', 'قرى الجيزة'];
  readonly impact = ['4 وجبات تُغني أُسرة عن الجوع', 'وجبة ساخنة تساعد طفل عالحياة', 'سقي ماء يحافظ على كرامة إنسان', 'اطعام أطفال يبنوا مستقبل غد'];

  ngOnInit(): void {
    const lg = window.matchMedia('(min-width: 1024px)');
    const md = window.matchMedia('(min-width: 768px)');
    const update = () => {
      this.perView.set(lg.matches ? 6 : md.matches ? 4 : 1);
      this.page.set(Math.min(this.page(), Math.max(0, this.pages().length - 1)));
    };
    update();
    lg.addEventListener('change', update);
    md.addEventListener('change', update);
    this.destroyRef.onDestroy(() => {
      lg.removeEventListener('change', update);
      md.removeEventListener('change', update);
    });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.mealsApi.list({ page: 1, limit: 60 }).subscribe({
      next: res => {
        this.meals.set(res.items);
        this.page.set(0);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }

  go(delta: number): void {
    const n = this.pages().length;
    if (n < 2) return;
    this.page.set((this.page() + delta + n) % n);
  }

  scrollToMeals(): void {
    document.getElementById('meals-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
