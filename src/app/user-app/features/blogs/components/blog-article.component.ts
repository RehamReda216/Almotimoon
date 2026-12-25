import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Blog } from '../../../../libs/models/api.models';
import { ButtonComponent, IconComponent, gregorianDate } from '../../../../libs/ui/design';
import { blogContent, blogMedia, blogTitle, splitContent } from '../blog-media';
import { BlogCarouselComponent } from './blog-carousel.component';

/**
 * One article as laid out in the Figma "المدونة" frames: media (video / photo / gallery carousel), the title
 * (40/60) and text (32/48) in #254133, then "اقرأ المزيد..." which opens the rest of the article in the mint
 * "باقى مقال" panel (article1 / article3 frames). `full` shows the whole text (article page).
 */
@Component({
  selector: 'app-blog-article',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent, IconComponent, BlogCarouselComponent],
  host: { class: 'block' },
  template: `
    @let b = blog();
    <article class="flex flex-col gap-2.5 md:gap-8 md:px-8 lg:px-[100px]" [attr.aria-labelledby]="'blog-title-' + b._id">
      <!-- media -->
      @switch (media().kind) {
        @case ('video') {
          @let m = $any(media());
          <div class="relative h-[289px] w-full overflow-hidden bg-ink md:h-[598px]">
            @if (playing()) {
              <video [src]="m.src" [attr.poster]="m.poster || null" controls autoplay playsinline class="h-full w-full bg-black object-contain"></video>
            } @else {
              @if (m.poster) { <img [src]="m.poster" [alt]="title()" class="h-full w-full object-cover" /> }
              <button type="button" (click)="playing.set(true)" [attr.aria-label]="'تشغيل فيديو: ' + title()"
                class="absolute left-1/2 top-1/2 grid h-[46px] w-[46px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-page text-ink transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-300 md:h-[101px] md:w-[101px]">
                <svg class="ms-0.5 h-[21px] w-5 md:h-[42px] md:w-10" viewBox="0 0 40 42" fill="currentColor" aria-hidden="true"><path [attr.d]="playPath" /></svg>
              </button>
            }
          </div>
        }
        @case ('carousel') {
          <app-blog-carousel class="md:-mx-8 lg:mx-0" [images]="$any(media()).images" [label]="title()" />
        }
        @case ('image') {
          <img [src]="$any(media()).src" [alt]="title()" class="h-[385px] w-full object-cover md:-mx-8 md:h-[800px] md:w-[calc(100%+4rem)] md:max-w-none lg:mx-0 lg:w-full" loading="lazy" />
        }
      }

      <!-- text -->
      <div class="px-2.5 text-start text-ink md:px-5">
        @if (full()) {
          <h1 [id]="'blog-title-' + b._id" class="text-[40px] font-medium leading-[60px] md:font-bold">{{ title() }}</h1>
          @if (meta()) { <p class="mt-2 text-paragraph2 text-muted">{{ meta() }}</p> }
        } @else {
          <h2 [id]="'blog-title-' + b._id" class="text-[40px] font-medium leading-[60px] md:font-bold">
            <a [routerLink]="['/blogs', b._id]" class="hover:underline focus-visible:underline focus-visible:outline-none">{{ title() }}</a>
          </h2>
        }
        @if (body()) {
          <p class="whitespace-pre-line text-[32px] font-medium leading-[48px] md:font-bold">{{ body() }}</p>
        }
      </div>

      <!-- rest of the article ("باقى مقال") -->
      @if (!full() && parts().rest && expanded()) {
        <div [id]="'blog-rest-' + b._id" class="flex animate-fade-in items-start rounded-xl bg-primary-100 px-5 py-2.5 md:px-[30px] md:py-6 lg:-mx-[100px]">
          <button type="button" (click)="expanded.set(false)" aria-label="إغلاق باقي المقال" class="shrink-0 rounded-full text-[#FB5A5A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FB5A5A] md:hidden">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path [attr.d]="closePath" /></svg>
          </button>
          <p class="min-w-0 flex-1 whitespace-pre-line p-2.5 text-start text-[32px] font-medium leading-[48px] text-ink md:font-bold">{{ parts().rest }}</p>
        </div>
      }

      @if (!full() && parts().rest) {
        <button appBtn="secondary" size="md" type="button" class="!w-[199px] self-center md:self-end"
          [attr.aria-expanded]="expanded()" [attr.aria-controls]="'blog-rest-' + b._id" (click)="expanded.set(!expanded())">
          {{ expanded() ? 'عرض أقل' : 'اقرأ المزيد...' }}
        </button>
      }

      @if (full() && safeLink()) {
        <a [href]="safeLink()" target="_blank" rel="noopener" class="ds-link inline-flex items-center gap-2 self-start px-2.5 text-paragraph2 font-bold md:px-5">
          المصدر / رابط ذو صلة <app-icon name="arrow-left" [size]="16" />
        </a>
      }
    </article>
  `,
})
export class BlogArticleComponent {
  blog = input.required<Blog>();
  /** Article page: whole text, h1, no "read more". */
  full = input(false);

  expanded = signal(false);
  playing = signal(false);

  readonly playPath =
    'M10.554 42c-1.805 0-3.518-.43-5.026-1.29C1.965 38.672 0 34.528 0 29.072V12.928C0 7.45 1.965 3.328 5.528 1.29 9.092-.747 13.684-.362 18.48 2.377l14.095 8.06C37.35 13.178 40 16.937 40 21.012c0 4.075-2.627 7.834-7.424 10.573l-14.095 8.06C15.717 41.208 13.021 42 10.554 42Zm0-38.626c-1.234 0-2.33.271-3.312.837-2.467 1.404-3.815 4.506-3.815 8.717v16.121c0 4.211 1.348 7.29 3.815 8.717 2.467 1.426 5.848 1.019 9.526-1.087l14.095-8.06c3.678-2.106 5.711-4.8 5.711-7.63 0-2.83-2.033-5.525-5.711-7.63L16.768 5.298c-2.239-1.268-4.34-1.924-6.214-1.924Z';
  readonly closePath =
    'M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2Zm3.7 12.3a.99.99 0 0 1 0 1.4.99.99 0 0 1-1.4 0L12 13.4l-2.3 2.3a.99.99 0 0 1-1.4 0 .99.99 0 0 1 0-1.4l2.3-2.3-2.3-2.3a.99.99 0 0 1 0-1.4.99.99 0 0 1 1.4 0l2.3 2.3 2.3-2.3a.99.99 0 0 1 1.4 0 .99.99 0 0 1 0 1.4L13.4 12l2.3 2.3Z';

  title = computed(() => blogTitle(this.blog()));
  media = computed(() => blogMedia(this.blog()));
  parts = computed(() => splitContent(blogContent(this.blog())));
  body = computed(() => (this.full() ? blogContent(this.blog()) : this.parts().preview));

  meta = computed(() => {
    const b = this.blog();
    const author = b.author && typeof b.author === 'object' ? b.author.name ?? '' : '';
    const when = b.date || b.createdAt;
    return [author, when ? gregorianDate(when) : '', b.hijri_date ?? ''].filter(Boolean).join(' · ');
  });

  /** only http(s) links (no javascript: urls) */
  safeLink = computed(() => {
    const link = this.blog().link?.trim();
    return link && /^https?:\/\//i.test(link) ? link : null;
  });
}
