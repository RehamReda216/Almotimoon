import { ChangeDetectionStrategy, Component, OnDestroy, computed, effect, input, output, signal, untracked } from '@angular/core';
import { MediaRef } from '../../../../libs/models/api.models';
import { AttachmentChanges } from '../../../../libs/ui/attachments-editor.component';
import { IconComponent } from '../../../../libs/ui/design';
import { mediaUrl } from '../../../../libs/utils/format';

interface NewItem {
  file: File;
  url: string;
  video: boolean;
}

/**
 * Gallery editor for the blog form, in the UI kit style. Same contract as the shared `app-attachments-editor`
 * (emits {keepIds, files, dirty}; the form sends keep_attachments only once dirty), plus video previews.
 * Existing media can be removed or moved to the front; new files can be removed before saving.
 */
@Component({
  selector: 'app-blog-media-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <div>
      <ul class="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5" aria-label="الوسائط">
        @for (m of kept(); track m.mediaId; let i = $index) {
          <li class="group relative aspect-square overflow-hidden rounded-xl border border-line-card bg-white">
            @if (m.type === 'video') {
              <video [src]="url(m)" class="h-full w-full object-cover" muted preload="metadata"></video>
              <span class="absolute end-1.5 top-1.5 rounded-pill bg-ink/70 px-2 py-0.5 text-tiny font-bold text-white">فيديو</span>
            } @else {
              <img [src]="url(m)" alt="" class="h-full w-full object-cover" />
            }
            @if (i === 0) { <span class="absolute start-1.5 top-1.5 rounded-pill bg-primary-700 px-2 py-0.5 text-tiny font-bold text-white">الأولى</span> }
            <div class="absolute inset-x-0 bottom-0 flex justify-between bg-ink/50 p-1 opacity-100 transition md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
              @if (i !== 0) {
                <button type="button" (click)="makeFirst(i)" class="grid h-7 w-7 place-items-center rounded-full text-white hover:bg-white/20" aria-label="نقلها إلى البداية" title="نقلها إلى البداية">
                  <app-icon name="star" [size]="14" />
                </button>
              } @else { <span></span> }
              <button type="button" (click)="removeExisting(i)" class="grid h-7 w-7 place-items-center rounded-full text-white hover:bg-white/20" aria-label="حذف" title="حذف">
                <app-icon name="trash" [size]="14" />
              </button>
            </div>
          </li>
        }
        @for (n of added(); track n.url; let i = $index) {
          <li class="relative aspect-square overflow-hidden rounded-xl border-2 border-dashed border-primary-300 bg-white">
            @if (n.video) {
              <video [src]="n.url" class="h-full w-full object-cover" muted preload="metadata"></video>
            } @else {
              <img [src]="n.url" alt="" class="h-full w-full object-cover" />
            }
            <span class="absolute start-1.5 top-1.5 rounded-pill bg-secondary-500 px-2 py-0.5 text-tiny font-bold text-white">{{ n.video ? 'فيديو جديد' : 'جديدة' }}</span>
            <button type="button" (click)="removeNew(i)" class="absolute bottom-1.5 end-1.5 grid h-7 w-7 place-items-center rounded-full bg-ink/70 text-white" aria-label="إزالة">
              <app-icon name="x-mark" [size]="14" [stroke]="2.5" />
            </button>
          </li>
        }
        @if (remaining() > 0) {
          <li>
            <label class="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line-input bg-white text-[13px] font-bold text-primary-600 transition-colors hover:border-primary-500 focus-within:border-primary-600">
              <app-icon name="plus" [size]="22" />
              <span>إضافة</span>
              <input type="file" class="sr-only" accept="image/*,video/*" multiple (change)="onPick($event)" aria-label="إضافة صور أو فيديو" />
            </label>
          </li>
        }
      </ul>
      <p class="mt-2 text-caption text-muted">
        حتى {{ max() }} ملفات.
        @if (removedCount() > 0) { <span class="text-danger-text">سيتم حذف {{ removedCount() }} عند الحفظ.</span> }
      </p>
    </div>
  `,
})
export class BlogMediaEditorComponent implements OnDestroy {
  existing = input<MediaRef[] | null | undefined>([]);
  max = input(10);
  changed = output<AttachmentChanges>();

  kept = signal<MediaRef[]>([]);
  added = signal<NewItem[]>([]);
  private dirty = false;

  private isMedia = (m: MediaRef) => !m.type || m.type === 'image' || m.type === 'video';
  private original = computed(() => (this.existing() ?? []).filter(m => !!m.mediaId && this.isMedia(m)));
  /** other attachment types (documents) are not shown here but always kept */
  private hiddenIds = computed(() => (this.existing() ?? []).filter(m => !!m.mediaId && !this.isMedia(m)).map(m => String(m.mediaId)));
  remaining = computed(() => this.max() - this.kept().length - this.added().length);
  removedCount = computed(() => this.original().length - this.kept().length);

  constructor() {
    // reset when the article being edited changes
    effect(() => {
      const list = this.original();
      untracked(() => {
        this.kept.set([...list]);
        this.setAdded([]);
        this.dirty = false;
      });
    });
  }

  ngOnDestroy(): void {
    this.added().forEach(n => URL.revokeObjectURL(n.url));
  }

  url(m: MediaRef): string {
    return mediaUrl(m);
  }

  onPick(event: Event): void {
    const el = event.target as HTMLInputElement;
    const picked = Array.from(el.files ?? []).filter(f => f.type.startsWith('image/') || f.type.startsWith('video/'));
    el.value = '';
    const room = Math.max(this.remaining(), 0);
    const next = picked.slice(0, room).map(file => ({ file, url: URL.createObjectURL(file), video: file.type.startsWith('video/') }));
    this.added.set([...this.added(), ...next]);
    this.emit();
  }

  removeNew(i: number): void {
    const item = this.added()[i];
    if (item) URL.revokeObjectURL(item.url);
    this.added.set(this.added().filter((_, idx) => idx !== i));
    this.emit();
  }

  removeExisting(i: number): void {
    this.kept.set(this.kept().filter((_, idx) => idx !== i));
    this.emit();
  }

  makeFirst(i: number): void {
    const list = [...this.kept()];
    const [m] = list.splice(i, 1);
    this.kept.set([m, ...list]);
    this.emit();
  }

  private emit(): void {
    this.dirty = true;
    this.changed.emit({ keepIds: [...this.kept().map(m => String(m.mediaId)), ...this.hiddenIds()], files: this.added().map(n => n.file), dirty: this.dirty });
  }

  private setAdded(items: NewItem[]): void {
    this.added().forEach(n => URL.revokeObjectURL(n.url));
    this.added.set(items);
  }
}
