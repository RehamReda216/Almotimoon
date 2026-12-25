import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Simple on-brand error page body (404 / forbidden): a 3D illustration on a soft mint disc, the big code
 * in the brand gradient, a title, a line of text and projected actions. No Figma frame; uses the UI kit tokens.
 */
@Component({
  selector: 'app-status-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="container-content flex flex-col items-center px-4 pb-20 pt-10 text-center font-tajawal md:pb-[120px] md:pt-16" [attr.aria-labelledby]="'status-title-' + code()">
      <div class="relative grid h-[180px] w-[180px] place-items-center rounded-full bg-primary-50 md:h-[220px] md:w-[220px]">
        <span class="absolute inset-3 rounded-full border border-dashed border-primary-200" aria-hidden="true"></span>
        <img [src]="image()" alt="" class="relative h-[130px] w-[130px] object-contain md:h-[160px] md:w-[160px]" />
      </div>
      <p class="text-gradient-brand mt-6 font-roboto text-[72px] font-bold leading-none md:text-[96px]" aria-hidden="true">{{ code() }}</p>
      <h1 [id]="'status-title-' + code()" class="mt-4 text-[28px] font-bold leading-[42px] text-primary-700 md:text-section-title">{{ title() }}</h1>
      <p class="mt-2 max-w-[520px] text-paragraph2 text-primary-500 md:text-[18px] md:leading-7">{{ text() }}</p>
      <div class="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center sm:gap-4">
        <ng-content />
      </div>
    </section>
  `,
})
export class StatusPageComponent {
  code = input.required<string>();
  title = input.required<string>();
  text = input('');
  image = input('assets/design/illustrations/charity-box.png');
}
