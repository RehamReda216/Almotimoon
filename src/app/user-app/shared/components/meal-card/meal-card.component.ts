import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Kitchen, Meal } from '../../../../libs/models/api.models';
import { ArTextPipe, FirstImagePipe, MinutesPipe, PricePipe } from '../../../../libs/utils/format';

/** Meal card linking to /meals/:id. <app-meal-card [meal]="m" /> */
@Component({
  selector: 'app-meal-card',
  standalone: true,
  imports: [RouterLink, FirstImagePipe, ArTextPipe, MinutesPipe, PricePipe],
  templateUrl: './meal-card.component.html',
  styleUrl: './meal-card.component.css',
})
export class MealCardComponent {
  meal = input.required<Meal>();

  kitchen = computed<Kitchen | null>(() => {
    const k = this.meal().kitchen_id;
    return typeof k === 'object' ? k : null;
  });

  servings = computed(() => {
    const m = this.meal();
    if (m.min_number_of_servings && m.max_number_of_servings && m.min_number_of_servings !== m.max_number_of_servings) {
      return `${m.min_number_of_servings} - ${m.max_number_of_servings}`;
    }
    return m.max_number_of_servings || m.min_number_of_servings || null;
  });
}
