import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Card layout shared by the auth pages (logo + illustration + projected form). */
@Component({
  selector: 'app-auth-shell',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="flex justify-center min-h-[100vh] py-10">
      <div class="w-[98%] xl:w-[70%] px-4 lg:px-14">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-8 rounded-md shadow-custom bg-secondary-50 px-6 py-10 md:p-14">
          <div class="flex flex-col justify-center items-center gap-6">
            <a routerLink="/home" class="flex items-center gap-3 w-fit">
              <img src="assets/img/icons/Heart logo.png" class="h-8" alt="" />
              <span class="text-5xl font-bold whitespace-nowrap text-primary-600">مُطعِمُون</span>
            </a>
            <img class="w-[220px] md:w-[300px] lg:w-[340px]" [src]="illustration()" alt="" />
          </div>
          <div class="text-right text-primary-700">
            <div class="max-w-md mx-auto">
              <h1 class="text-2xl font-bold my-4 text-center md:text-right">{{ heading() }}</h1>
              @if (subheading()) {
                <p class="mb-6 text-center md:text-right">{{ subheading() }}</p>
              }
              <ng-content />
            </div>
          </div>
        </div>
      </div>
    </div>`,
})
export class AuthShellComponent {
  heading = input.required<string>();
  subheading = input<string>('');
  illustration = input<string>('assets/login/Layer_1.png');
}

/** Shared input classes for auth forms. */
export const AUTH_INPUT =
  'bg-transparent border border-[#D9D9D9] placeholder-primary-200 text-sm rounded-lg focus:ring-0 focus:border-primary-700 focus:outline-none block w-full p-2.5';
