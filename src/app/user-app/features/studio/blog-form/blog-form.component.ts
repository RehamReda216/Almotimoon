import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Blog } from '../../../../libs/models/api.models';
import { BlogPayload, BlogsService } from '../../../../libs/services/api/content.services';
import { AttachmentChanges } from '../../../../libs/ui/attachments-editor.component';
import { ButtonComponent, DS_FORMS, IconComponent, NotifyService, SkeletonComponent } from '../../../../libs/ui/design';
import { MediaPipe } from '../../../../libs/utils/format';
import { BlogMediaEditorComponent } from './blog-media-editor.component';

@Component({
  selector: 'app-blog-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, ButtonComponent, IconComponent, SkeletonComponent, ...DS_FORMS, BlogMediaEditorComponent, MediaPipe],
  templateUrl: './blog-form.component.html',
})
export class BlogFormComponent implements OnInit, OnDestroy {
  /** present on /studio/blogs/:id/edit */
  id = input<string>();

  private fb = inject(FormBuilder);
  private blogs = inject(BlogsService);
  private notify = inject(NotifyService);
  private router = inject(Router);

  loading = signal(false);
  saving = signal(false);
  existing = signal<Blog | null>(null);
  thumbnail: File | null = null;
  thumbnailPreview = signal<string | null>(null);
  /** shown after a submit attempt without a cover (new articles only) */
  coverMissing = signal(false);
  media: AttachmentChanges = { keepIds: [], files: [], dirty: false };
  categories = signal<string[]>([]);

  form = this.fb.nonNullable.group({
    title_ar: ['', [Validators.required, Validators.maxLength(300)]],
    title_en: ['', [Validators.maxLength(300)]],
    excerpt_ar: ['', [Validators.maxLength(500)]],
    excerpt_en: ['', [Validators.maxLength(500)]],
    content_ar: ['', [Validators.required, Validators.minLength(20)]],
    content_en: [''],
    link: ['', [Validators.pattern(/^https?:\/\/\S+$/)]],
    date: [new Date().toISOString().slice(0, 10)],
    category: [''],
  });

  get isEdit(): boolean {
    return !!this.id();
  }

  ngOnInit(): void {
    const id = this.id();
    if (!id) return;
    this.loading.set(true);
    this.blogs
      .get(id)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: b => {
          this.existing.set(b);
          this.categories.set(b.categories ?? []);
          this.form.patchValue({
            title_ar: b.title_ar ?? '',
            title_en: b.title_en ?? '',
            excerpt_ar: b.excerpt_ar ?? '',
            excerpt_en: b.excerpt_en ?? '',
            content_ar: b.content_ar ?? '',
            content_en: b.content_en ?? '',
            link: b.link ?? '',
            date: (b.date || b.createdAt || '').slice(0, 10),
          });
        },
        error: err => {
          this.notify.error(err);
          this.router.navigate(['/profile'], { queryParams: { tab: 'blogs' } });
        },
      });
  }

  ngOnDestroy(): void {
    const url = this.thumbnailPreview();
    if (url) URL.revokeObjectURL(url);
  }

  addCategory(): void {
    const value = this.form.controls.category.value.trim();
    if (value && !this.categories().includes(value)) this.categories.update(list => [...list, value]);
    this.form.controls.category.setValue('');
  }

  onCategoryKey(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ',' || event.key === '،') {
      event.preventDefault();
      this.addCategory();
    }
  }

  removeCategory(c: string): void {
    this.categories.update(list => list.filter(x => x !== c));
  }

  onThumbnail(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.notify.error('يرجى اختيار صورة');
      return;
    }
    const old = this.thumbnailPreview();
    if (old) URL.revokeObjectURL(old);
    this.thumbnail = file;
    this.thumbnailPreview.set(URL.createObjectURL(file));
    this.coverMissing.set(false);
  }

  submit(): void {
    this.coverMissing.set(!this.isEdit && !this.thumbnail);
    if (this.form.invalid || this.coverMissing()) {
      this.form.markAllAsTouched();
      this.notify.error(this.form.invalid ? 'يرجى مراجعة الحقول المطلوبة' : 'يرجى اختيار صورة الغلاف للمقال');
      return;
    }
    const v = this.form.getRawValue();
    const payload: BlogPayload = {
      title_ar: v.title_ar.trim(),
      title_en: v.title_en.trim() || v.title_ar.trim(),
      content_ar: v.content_ar.trim(),
      content_en: v.content_en.trim() || v.content_ar.trim(),
      excerpt_ar: v.excerpt_ar.trim() || v.content_ar.trim().slice(0, 200),
      excerpt_en: v.excerpt_en.trim() || v.excerpt_ar.trim() || v.content_ar.trim().slice(0, 200),
      categories: this.categories(),
    };
    if (v.date) payload.date = new Date(v.date).toISOString();
    if (v.link.trim()) payload.link = v.link.trim();

    this.saving.set(true);
    const files = { thumbnail: this.thumbnail, attachments: this.media.files };
    const id = this.id();
    if (id && this.media.dirty) payload.keep_attachments = this.media.keepIds;
    const request$ = id ? this.blogs.update(id, payload, files) : this.blogs.create(payload, files);
    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: blog => {
        this.notify.success(id ? 'تم تحديث المقال' : 'تم نشر المقال');
        this.router.navigate(['/blogs', blog?._id || id]);
      },
      error: err => this.notify.error(err),
    });
  }
}
