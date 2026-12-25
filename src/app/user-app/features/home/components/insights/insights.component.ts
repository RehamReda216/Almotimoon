import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Blog, Metadata } from '../../../../../libs/models/api.models';
import { BlogsService, MetadataService } from '../../../../../libs/services/api/content.services';
import { LoaderComponent } from '../../../../../libs/ui/ui.components';
import { ArNumberPipe, ArTextPipe, mediaUrl } from '../../../../../libs/utils/format';
import { SectionComponent } from '../../../../shared/components/section/section.component';

@Component({
  selector: 'app-insights',
  standalone: true,
  imports: [SectionComponent, RouterLink, ArNumberPipe, ArTextPipe, LoaderComponent],
  templateUrl: './insights.component.html',
  styleUrl: './insights.component.css',
})
export class InsightsComponent implements OnInit {
  private metadataService = inject(MetadataService);
  private blogsService = inject(BlogsService);

  metadata = signal<Metadata | null>(null);
  statsLoading = signal(true);
  blogs = signal<Blog[]>([]);

  cards = computed(() => {
    const m = this.metadata();
    if (!m) return [];
    return [
      { icon: 'fa-dove', value: m.volunteers_count, label: 'ملائكة الخير (متطوعون)' },
      { icon: 'fa-store', value: m.food_suppliers_count, label: 'الشركاء المباركون' },
      { icon: 'fa-bag-shopping', value: m.meals_delivered, label: 'الوجبات الموزعة' },
      { icon: 'fa-people-group', value: m.meetups_count, label: 'التجمعات المنفذة' },
    ];
  });

  ngOnInit(): void {
    this.metadataService.get().subscribe({
      next: m => { this.metadata.set(m); this.statsLoading.set(false); },
      error: () => this.statsLoading.set(false),
    });
    this.blogsService.list({ per_page: 2 }).subscribe({
      next: res => this.blogs.set(res.items),
      error: () => this.blogs.set([]),
    });
  }

  blogImage(blog: Blog): string {
    const image = blog.thumbnail?.url ? blog.thumbnail : blog.attachments?.find(a => a.type === 'image');
    return mediaUrl(image, 'assets/insights_section/blog_card1.png');
  }
}
