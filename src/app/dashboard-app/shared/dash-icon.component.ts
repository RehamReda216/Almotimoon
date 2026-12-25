import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { DASH_ICONS, DashIconName } from './dash-icons';

/** Inline Figma icon from the dash-* frames (stroke follows currentColor). Width in px; height keeps the aspect ratio. */
@Component({
  selector: 'dash-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
  host: {
    class: 'inline-flex shrink-0 items-center justify-center leading-none [&>svg]:h-full [&>svg]:w-full',
    '[innerHTML]': 'svg()',
    '[style.width.px]': 'width()',
    '[style.height.px]': 'height()',
    'aria-hidden': 'true',
  },
})
export class DashIconComponent {
  private sanitizer = inject(DomSanitizer);
  name = input.required<DashIconName>();
  size = input<number | null>(null);

  private dims = computed(() => {
    const [, , w, h] = DASH_ICONS[this.name()].vb.split(' ').map(Number);
    return { w, h };
  });
  width = computed(() => this.size() ?? this.dims().w);
  height = computed(() => (this.width() * this.dims().h) / this.dims().w);
  svg = computed<SafeHtml>(() => {
    const def = DASH_ICONS[this.name()];
    return this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${def.vb}" fill="none">${def.body}</svg>`);
  });
}
