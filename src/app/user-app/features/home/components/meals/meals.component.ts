import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meal } from '../../../../../libs/models/api.models';
import { MealsService } from '../../../../../libs/services/api/content.services';
import { EmptyStateComponent, LoaderComponent } from '../../../../../libs/ui/ui.components';
import { MealCardComponent } from '../../../../shared/components/meal-card/meal-card.component';
import { SectionComponent } from '../../../../shared/components/section/section.component';

@Component({
  selector: 'app-meals',
  standalone: true,
  imports: [SectionComponent, MealCardComponent, RouterLink, LoaderComponent, EmptyStateComponent],
  templateUrl: './meals.component.html',
  styleUrl: './meals.component.css',
})
export class MealsComponent implements OnInit {
  private mealsService = inject(MealsService);
  meals = signal<Meal[]>([]);
  loading = signal(true);

  ngOnInit(): void {
    this.mealsService.list({ per_page: 3 }).subscribe({
      next: res => { this.meals.set(res.items); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }
}
