import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { HEROICONS, HeroIconName } from './heroicons';
import { FigmaIconName, ICON_REGISTRY } from './icon-registry';

export type IconName = FigmaIconName | HeroIconName;

const svgCache = new Map<string, SafeHtml>();

/**
 * Inline SVG icon from the Figma export (see icon-registry.ts) or Heroicons outline.
 *   <app-icon name="calendar" />                       24px, colour = currentColor (use text-* classes)
 *   <app-icon name="map-pin" [size]="20" class="text-primary-700" />
 * Multi-colour icons (badges like "map-badge", "close-badge") keep their Figma colours.
 * The icon is aria-hidden unless you pass [label].
 */
@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
  host: {
    class: 'inline-flex shrink-0 items-center justify-center leading-none [&>svg]:h-full [&>svg]:w-full',
    '[innerHTML]': 'svg()',
    '[style.width.px]': 'width()',
    '[style.height.px]': 'height()',
    '[attr.aria-hidden]': 'label() ? null : "true"',
    '[attr.role]': 'label() ? "img" : null',
    '[attr.aria-label]': 'label() || null',
  },
})
export class IconComponent {
  private sanitizer = inject(DomSanitizer);

  name = input.required<IconName>();
  /** Width in px (height follows the icon's aspect ratio). Defaults to the Figma size. */
  size = input<number | null>(null);
  /** Stroke width for Heroicons (Figma icons keep their own). */
  stroke = input(1.5);
  label = input<string>('');

  private viewBox = computed(() => {
    const def = (ICON_REGISTRY as Record<string, { viewBox: string }>)[this.name()];
    return def ? def.viewBox : '0 0 24 24';
  });
  private ratio = computed(() => {
    const [, , w, h] = this.viewBox().split(' ').map(Number);
    return { w: w || 24, h: h || 24 };
  });
  width = computed(() => this.size() ?? this.ratio().w);
  height = computed(() => (this.width() * this.ratio().h) / this.ratio().w);

  svg = computed<SafeHtml>(() => {
    const name = this.name();
    const key = `${name}|${this.stroke()}`;
    const cached = svgCache.get(key);
    if (cached) return cached;
    let markup: string;
    const fig = (ICON_REGISTRY as Record<string, { viewBox: string; body: string }>)[name];
    if (fig) {
      markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${fig.viewBox}" fill="none">${fig.body}</svg>`;
    } else {
      const d = HEROICONS[name as HeroIconName] ?? '';
      markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${this.stroke()}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
    }
    // Static, build-time markup from our own registry: safe to trust.
    const safe = this.sanitizer.bypassSecurityTrustHtml(markup);
    svgCache.set(key, safe);
    return safe;
  });
}
