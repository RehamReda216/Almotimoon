import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Blog, Metadata } from '../../../../libs/models/api.models';
import { BlogsService, MetadataService } from '../../../../libs/services/api/content.services';
import { ButtonComponent, DS_ASSETS, IconComponent, SkeletonComponent, formatCount } from '../../../../libs/ui/design';
import { ar, mediaUrl } from '../../../../libs/utils/format';
import { DEFAULT_STORIES, HomeStory } from '../home.data';
import { HomeHeadingComponent } from './home-heading.component';

/**
 * "أثرنا معاً": two story cards (latest blog posts, design copy as a fallback) + three stats from GET /api/metadata.
 * Desktop: cards side by side (608×355), stats 3 × 396. Tablet/mobile: cards stacked, stats in one row.
 */
@Component({
  selector: 'app-home-impact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent, IconComponent, SkeletonComponent, HomeHeadingComponent],
  host: { class: 'block' },
  template: `
    <section class="container-content flex flex-col gap-8 px-4 md:gap-10 md:px-8 lg:px-0" aria-labelledby="home-impact-title">
      <app-home-heading id="home-impact-title" title="أثرنا معاً" [large]="true" />

      <div class="flex flex-col gap-4 lg:gap-6">
        <!-- story cards (first one sits on the left on desktop, on top on tablet/mobile) -->
        <div class="flex flex-col gap-4 lg:flex-row-reverse lg:gap-6">
          @for (s of stories(); track $index) {
            <article class="flex h-[355px] min-w-0 flex-1 overflow-hidden rounded-2xl bg-primary-700">
              <div class="flex min-w-0 flex-1 flex-col items-center justify-center gap-4 px-4">
                <h3 class="line-clamp-3 w-full text-start text-[24px] font-bold leading-9 text-primary-50">{{ s.title }}</h3>
                <p class="line-clamp-4 w-full text-start text-[16px] font-bold leading-6 text-primary-50/90">{{ s.text }}</p>
                <a appBtn="story" size="sm" [routerLink]="s.link" class="!min-h-[45px] !px-2.5 !text-[16px]">
                  اعرف القصة <app-icon name="arrow-left" [size]="20" />
                </a>
              </div>
              <img [src]="s.image" [alt]="s.title" loading="lazy" class="h-full min-w-0 flex-1 rounded-l-2xl object-cover" />
            </article>
          }
        </div>

        <!-- stats -->
        <div class="flex gap-3 px-2.5 md:gap-[26px] md:px-10 lg:px-0" role="list">
          @if (statsLoading()) {
            @for (i of [1, 2, 3]; track i) {
              <app-skeleton class="h-[127px] flex-1 !rounded-xl md:h-[206px] lg:h-[187px]" />
            }
          } @else {
            @for (st of stats(); track st.label) {
              <div role="listitem"
                class="flex min-w-0 flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-primary-500 bg-page px-1 py-2 text-center md:justify-start md:gap-[18px] md:px-4 md:py-[17px] lg:px-[50px]">
                <img [src]="st.image" alt="" class="h-8 w-8 object-contain md:h-[60px] md:w-[60px]" />
                <p class="text-[14px] font-bold leading-[17px] text-ink md:font-roboto md:text-[32px] md:leading-[38px]" dir="ltr">{{ st.value }}</p>
                <p class="text-[16px] font-medium leading-[19px] text-ink">{{ st.label }}</p>
              </div>
            }
          }
        </div>
      </div>
    </section>
  `,
})
export class HomeImpactComponent implements OnInit {
  private metadataService = inject(MetadataService);
  private blogsService = inject(BlogsService);

  metadata = signal<Metadata | null>(null);
  statsLoading = signal(true);
  blogs = signal<Blog[]>([]);

  /** Right-to-left visual order: ملائكة التوصيل, الشركاء المباركون, الوجبات المشاركة. */
  stats = computed(() => {
    const m = this.metadata();
    const v = (n: number | undefined) => (m ? formatCount(n ?? 0) : '—');
    return [
      { image: DS_ASSETS.stats.delivery, value: v(m?.volunteers_count), label: 'ملائكة التوصيل' },
      { image: DS_ASSETS.stats.partners, value: v(m?.food_suppliers_count), label: 'الشركاء المباركون' },
      { image: DS_ASSETS.stats.meals, value: v(m?.meals_delivered), label: 'الوجبات المشاركة' },
    ];
  });

  stories = computed<HomeStory[]>(() => {
    const posts = this.blogs().slice(0, 2);
    if (posts.length < 2) return DEFAULT_STORIES;
    return posts.map((b, i) => ({
      title: ar(b.title_ar, b.title_en),
      text: ar(b.excerpt_ar, b.excerpt_en) || ar(b.content_ar, b.content_en),
      image: this.blogImage(b, DEFAULT_STORIES[i].image),
      link: ['/blogs', b._id],
    }));
  });

  ngOnInit(): void {
    this.metadataService.get().subscribe({
      next: m => {
        this.metadata.set(m);
        this.statsLoading.set(false);
      },
      error: () => this.statsLoading.set(false),
    });
    this.blogsService.list({ per_page: 2 }).subscribe({
      next: res => this.blogs.set(res.items),
      error: () => this.blogs.set([]),
    });
  }

  private blogImage(blog: Blog, fallback: string): string {
    const image = blog.thumbnail?.url ? blog.thumbnail : blog.attachments?.find(a => a.type === 'image');
    return mediaUrl(image, fallback);
  }
}
