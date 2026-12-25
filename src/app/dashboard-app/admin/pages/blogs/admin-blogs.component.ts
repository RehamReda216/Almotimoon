import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Blog, BlogsService, ConfirmService, NotifyService } from '../../../../libs';
import { DsPaginationComponent } from '../../../../libs/ui/design/display/display.components';
import { IconComponent } from '../../../../libs/ui/design/icons/icon.component';
import { gregorianDate } from '../../../../libs/utils/arabic-dates';
import { mediaUrl } from '../../../../libs/utils/format';
import { DashImageEditorComponent, EditorItem, saveAttachmentOrder } from '../../../shared/dash-image-editor.component';
import { DASH_CARD, DASH_UI } from '../../../shared/dash-ui.components';
import { TILE_GRADIENTS, exportRows, initials } from '../../../shared/dash-utils';

const PER_PAGE = 10;
const BLOG_GRADIENTS = [
  'linear-gradient(145deg,#254133 0%,#4A8266 100%)',
  'linear-gradient(145deg,#91843B 0%,#C4B76E 100%)',
  'linear-gradient(145deg,#1F6F8B 0%,#4AAFCB 100%)',
];

@Component({
  selector: 'app-admin-blogs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...DASH_UI, RouterLink, IconComponent, DsPaginationComponent, DashImageEditorComponent],
  template: `
    <dash-page-head title="المدونة" subtitle="إدارة المقالات والمحتوى المجتمعي">
      <dash-export-menu [disabled]="!blogs().length" (export)="export($event)" />
      <a routerLink="/studio/blogs/new" class="flex h-[38px] items-center gap-1.5 rounded-[40px] border-[1.33px] border-[rgba(55,98,77,0.09)] bg-white px-4 text-[13px] font-medium text-primary-700 transition hover:bg-primary-50">
        <app-icon name="plus" [size]="14" /> مقال جديد
      </a>
      <a href="/blogs" target="_blank" rel="noopener" class="flex h-[38px] items-center gap-[7px] rounded-[40px] bg-dash-nav-active px-[18px] text-[13px] font-medium leading-5 text-white shadow-[0_4px_12px_rgba(55,98,77,0.22)] transition hover:brightness-110">
        <span>معاينة مباشرة</span><dash-icon name="external" [size]="13" />
      </a>
    </dash-page-head>

    @if (error()) {
      <dash-error class="mt-5" [message]="error()" (retry)="load()" />
    }

    <div class="mt-5 flex flex-col gap-5">
      @for (b of blogs(); track b._id; let i = $index) {
        <article [class]="card + ' group flex min-h-[181px] overflow-hidden'">
          <!-- thumbnail (right) -->
          <a [href]="'/blogs/' + b._id" target="_blank" rel="noopener" class="relative hidden w-[200px] shrink-0 flex-col items-center justify-center gap-3 sm:flex" [style.background]="gradient(i)" [attr.aria-label]="'معاينة ' + title(b)">
            @if (thumb(b); as t) {
              <img [src]="t" alt="" class="absolute inset-0 h-full w-full object-cover" loading="lazy" />
              <span class="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent"></span>
            } @else {
              <dash-icon name="pen" [size]="46" class="relative text-white/90" />
            }
            @if (b.categories?.length) {
              <span class="relative rounded-[40px] bg-black/15 px-2.5 py-[3px] text-[11px] font-bold leading-4 text-white/75" [class.mt-auto]="thumb(b)" [class.mb-4]="thumb(b)">{{ b.categories![0] }}</span>
            }
          </a>
          <!-- content -->
          <div class="flex min-w-0 flex-1 flex-col justify-between gap-3 px-6 py-[22px]" dir="ltr">
            <div dir="rtl" style="text-align:left">
              <p class="text-[11px] leading-4 text-[#7A9E8A]">{{ date(b) }}</p>
              <h2 class="pt-2 text-[17px] font-bold leading-6 text-ink-dash">
                <a [href]="'/blogs/' + b._id" target="_blank" rel="noopener" class="hover:underline">{{ title(b) }}</a>
              </h2>
              <p class="line-clamp-2 pt-2 text-[13px] leading-[21px] text-primary-600">{{ b.excerpt_ar || b.excerpt_en }}</p>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2">
                <span class="grid h-7 w-7 place-items-center rounded-lg text-[11px] font-bold text-white" style="background: linear-gradient(135deg,#37624D 0%,#709E87 100%)">{{ authorLetter(b) }}</span>
                <p class="text-[11px] leading-4 text-[#7A9E8A]" dir="rtl">الكاتب: <span class="text-[13px] font-medium text-ink">{{ author(b) }}</span></p>
              </div>
              <div class="flex flex-wrap items-center gap-2 transition lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
                <button type="button" (click)="remove(b)" class="flex h-[31px] items-center rounded-lg border-[0.67px] border-[#E53935]/20 bg-[#FEF2F2] px-3 text-[12px] font-medium text-[#E53935] hover:bg-[#FDE2E2]">حذف</button>
                <button type="button" (click)="editCarousel(b)" class="flex h-[31px] items-center gap-[5px] rounded-lg border-[0.67px] border-[#C4B76E]/25 bg-[#C4B76E]/[0.08] px-3 text-[12px] font-medium leading-[18px] text-secondary-400 hover:bg-[#C4B76E]/[0.16]">
                  <dash-icon name="monitor" [size]="12" /><span>تعديل كراوسيل الصور</span>
                </button>
                <a [routerLink]="['/studio/blogs', b._id, 'edit']" class="flex h-[31px] items-center gap-[5px] rounded-lg border-[0.67px] border-primary-600/[0.19] bg-primary-600/[0.07] px-3.5 text-[12px] font-medium leading-[18px] text-primary-700 hover:bg-primary-600/[0.14]">
                  <dash-icon name="edit" [size]="12" /><span>تعديل</span>
                </a>
              </div>
            </div>
          </div>
        </article>
      } @empty {
        @if (loading()) {
          @for (i of [1, 2, 3]; track i) { <dash-skel class="h-[181px]" /> }
        } @else if (!error()) {
          <div [class]="card + ' p-10 text-center'">
            <p class="text-[13px] text-[#7A9E8A]">لا توجد مقالات بعد</p>
            <a routerLink="/studio/blogs/new" class="mt-4 inline-block rounded-[40px] bg-primary-700 px-5 py-2 text-[12px] font-bold text-white">اكتب أول مقال</a>
          </div>
        }
      }
    </div>

    @if (totalPages() > 1) {
      <app-ds-pagination class="mt-6" [page]="page()" [totalPages]="totalPages()" (pageChange)="load($event)" />
    }

    <dash-image-editor [(open)]="editorOpen" [attachments]="editing()?.attachments ?? []" [saving]="saving()"
      title="تعديل كراوسيل الصور" [eyebrow]="editing() ? title(editing()!) : ''" subtitle="الصور التي تظهر في كراوسيل المقال، بالترتيب."
      coverLabel="الأولى" makeCoverLabel="اجعلها الأولى" (save)="saveCarousel($event)" />
  `,
})
export class AdminBlogsComponent implements OnInit {
  private blogsService = inject(BlogsService);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);

  readonly card = DASH_CARD;
  blogs = signal<Blog[]>([]);
  loading = signal(true);
  error = signal('');
  page = signal(1);
  totalPages = signal(1);
  editorOpen = signal(false);
  editing = signal<Blog | null>(null);
  saving = signal(false);

  ngOnInit(): void {
    this.load(1);
  }

  load(page = this.page()): void {
    this.page.set(page);
    this.loading.set(true);
    this.error.set('');
    this.blogs.set([]);
    this.blogsService.list({ page, per_page: PER_PAGE, limit: PER_PAGE }).subscribe({
      next: res => {
        this.blogs.set(res.items);
        this.totalPages.set(res.pagination?.total_pages ?? 1);
        this.loading.set(false);
      },
      error: (e: { message?: string }) => { this.error.set(e?.message || 'تعذّر تحميل المقالات.'); this.loading.set(false); },
    });
  }

  editCarousel(b: Blog): void {
    this.editing.set(b);
    this.editorOpen.set(true);
  }

  saveCarousel(items: EditorItem[]): void {
    const b = this.editing();
    if (!b) return;
    this.saving.set(true);
    saveAttachmentOrder(items, (keep, files) => this.blogsService.update(b._id, { keep_attachments: keep }, { attachments: files })).subscribe({
      next: attachments => {
        this.blogs.update(list => list.map(x => (x._id === b._id ? { ...x, attachments } : x)));
        this.saving.set(false);
        this.editorOpen.set(false);
        this.notify.success('تم تحديث صور المقال');
      },
      error: err => { this.saving.set(false); this.notify.error(err); },
    });
  }

  async remove(b: Blog): Promise<void> {
    const ok = await this.confirm.ask({ title: 'حذف المقال', message: `هل أنت متأكد من حذف «${this.title(b)}»؟`, confirmText: 'حذف', cancelText: 'تراجع', danger: true });
    if (!ok) return;
    this.blogsService.remove(b._id).subscribe({
      next: () => { this.notify.success('تم حذف المقال'); this.load(); },
      error: err => this.notify.error(err),
    });
  }

  title(b: Blog): string {
    return b.title_ar || b.title_en || '';
  }

  date(b: Blog): string {
    const d = b.date || b.createdAt;
    return d ? gregorianDate(d) : '';
  }

  author(b: Blog): string {
    return b.author && typeof b.author === 'object' ? b.author.name || 'فريق المطعمون' : 'فريق المطعمون';
  }

  authorLetter(b: Blog): string {
    return initials(this.author(b)).charAt(0);
  }

  thumb(b: Blog): string | null {
    const t = b.thumbnail?.url ? b.thumbnail : b.attachments?.find(a => !a.type || a.type === 'image');
    return t?.url ? mediaUrl(t) : null;
  }

  gradient(i: number): string {
    return BLOG_GRADIENTS[i % BLOG_GRADIENTS.length] ?? TILE_GRADIENTS[0];
  }

  export(kind: 'excel' | 'pdf'): void {
    exportRows(kind, 'المدونة', 'blogs', this.blogs(), [
      { header: 'العنوان', value: b => this.title(b) },
      { header: 'الكاتب', value: b => this.author(b) },
      { header: 'التاريخ', value: b => this.date(b) },
      { header: 'التصنيفات', value: b => (b.categories ?? []).join('، ') },
      { header: 'عدد الصور', value: b => b.attachments?.length ?? 0 },
    ]);
  }
}
