import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meal } from '../../../../libs/models/api.models';
import { IconComponent, IconName } from '../../../../libs/ui/design';
import { firstImage } from '../../../../libs/utils/format';
import { mealName, mealPlace, prepText, servingsText } from './meal-format';

export const MEAL_FALLBACK_IMAGE = 'assets/design/meals/meal-fallback.jpg';

/**
 * Meal card (Figma meals / kit-cards "meal2"): green title bar, photo, then place / servings / preparation rows
 * with the icons in the end column. Desktop 380×402 (title 32px), tablet/mobile 278–280×393 (title 24px).
 *   <app-meal-card [meal]="m" />   links to /meals/:id
 */
@Component({
  selector: 'app-meal-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  host: { class: 'block' },
  template: `
    <a [routerLink]="['/meals', meal()._id]"
      class="group flex h-full flex-col overflow-hidden rounded-[25px] bg-page shadow-[0_4px_4px_rgba(55,98,77,0.73)] transition duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-300">
      <div class="flex min-h-[93px] items-center justify-center rounded-t-[25px] bg-primary-700 px-2.5 py-8 lg:min-h-[102px]">
        <h3 class="line-clamp-1 text-center text-[24px] font-bold leading-[29px] text-primary-50 lg:text-[32px] lg:leading-[38px]">{{ name() }}</h3>
      </div>
      <div class="h-[170px] shrink-0 overflow-hidden bg-primary-50">
        <img [src]="image()" [alt]="name()" loading="lazy" class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      </div>
      <ul class="flex flex-col gap-[9px] px-5 py-5">
        @for (row of rows(); track row.icon) {
          <li class="flex items-center justify-between gap-2.5 ps-0 pe-[50px] lg:pe-[50px]">
            <span class="min-w-0 flex-1 truncate text-start text-[15px] leading-[18px] text-primary-700">{{ row.text }}</span>
            <app-icon [name]="row.icon" [size]="24" class="shrink-0 text-primary-700" />
          </li>
        }
      </ul>
    </a>
  `,
})
export class MealCardComponent {
  meal = input.required<Meal>();

  name = computed(() => mealName(this.meal()));
  image = computed(() => firstImage(this.meal().attachments, MEAL_FALLBACK_IMAGE));
  rows = computed(() => {
    const m = this.meal();
    const rows: { icon: IconName; text: string }[] = [
      { icon: 'info-location', text: mealPlace(m) },
      { icon: 'user', text: servingsText(m) },
      { icon: 'clock', text: prepText(m) },
    ];
    return rows.filter(r => !!r.text);
  });
}
