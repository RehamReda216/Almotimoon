import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

/**
 * Blog photo gallery (Figma "Frame 168" desktop / "Tablet slider" / "Slider Mobile").
 * Full-width slides, 100/95/60-px arrow zones on both sides, position dots at the bottom
 * (25px, 14px on mobile; active #254133, others #DEEDE6). Swipe works on touch screens.
 * The frames put the first dot on the left, so the slider runs left to right.
 */
@Component({
  selector: 'app-blog-carousel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div
      dir="ltr"
      class="relative h-[475px] w-full overflow-hidden bg-white md:h-[665px] lg:bg-[#E2DBB6]"
      role="region"
      aria-roledescription="carousel"
      [attr.aria-label]="label()"
      (touchstart)="onTouchStart($event)"
      (touchend)="onTouchEnd($event)"
      (keydown.arrowleft)="prev()"
      (keydown.arrowright)="next()"
    >
      <div class="flex h-full transition-transform duration-500 ease-out motion-reduce:transition-none" [style.transform]="'translateX(-' + index() * 100 + '%)'">
        @for (src of images(); track src; let i = $index) {
          <div class="h-full w-full shrink-0" role="group" aria-roledescription="slide" [attr.aria-label]="(i + 1) + ' / ' + images().length" [attr.aria-hidden]="i !== index()">
            <img [src]="src" [alt]="label() + ' - صورة ' + (i + 1)" class="h-full w-full object-cover" [attr.loading]="i === 0 ? null : 'lazy'" />
          </div>
        }
      </div>

      @if (images().length > 1) {
        <button type="button" (click)="prev()" aria-label="الصورة السابقة"
          class="absolute inset-y-0 left-0 grid w-[60px] place-items-center text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-50 md:w-[95px] lg:w-[100px] lg:text-primary-50">
          <svg width="12" height="16" viewBox="4.5 2.1 12.5 16.5" fill="none" overflow="visible" aria-hidden="true"><path d="M17.04 18.6 4.54 10.1l12.5-8" stroke="currentColor" stroke-width="4" /></svg>
        </button>
        <button type="button" (click)="next()" aria-label="الصورة التالية"
          class="absolute inset-y-0 right-0 grid w-[60px] place-items-center text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-50 md:w-[95px] lg:w-[100px] lg:text-primary-50">
          <svg width="12" height="16" viewBox="1.4 2.07 12.5 16.5" fill="none" overflow="visible" aria-hidden="true"><path d="m1.4 2.07 12.5 8.5-12.5 8" stroke="currentColor" stroke-width="4" /></svg>
        </button>
        <div class="absolute inset-x-0 bottom-[31px] flex justify-center gap-[21px] md:bottom-[47px] lg:bottom-5">
          @for (src of images(); track src; let i = $index) {
            <button type="button" (click)="go(i)" [attr.aria-label]="'الصورة ' + (i + 1)" [attr.aria-current]="i === index() ? 'true' : null"
              class="h-[14px] w-[14px] rounded-full transition-colors md:h-[25px] md:w-[25px]"
              [class]="i === index() ? 'bg-ink' : 'bg-primary-100'"></button>
          }
        </div>
      }
    </div>
  `,
})
export class BlogCarouselComponent {
  images = input.required<string[]>();
  label = input('صور المقال');

  index = signal(0);
  private count = computed(() => this.images().length);
  private touchX: number | null = null;

  go(i: number): void {
    const n = this.count();
    if (n) this.index.set(((i % n) + n) % n);
  }
  next(): void {
    this.go(this.index() + 1);
  }
  prev(): void {
    this.go(this.index() - 1);
  }

  onTouchStart(e: TouchEvent): void {
    this.touchX = e.touches[0]?.clientX ?? null;
  }
  onTouchEnd(e: TouchEvent): void {
    if (this.touchX === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? this.touchX) - this.touchX;
    this.touchX = null;
    if (Math.abs(dx) < 40) return;
    if (dx < 0) this.next();
    else this.prev();
  }
}
