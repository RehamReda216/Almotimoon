import { Component, OnDestroy, computed, effect, input, output, signal, untracked } from '@angular/core';
import { MediaRef } from '../models/api.models';
import { mediaUrl } from '../utils/format';

/** What a form sends on update: ids of existing media to keep + new files to append. */
export interface AttachmentChanges {
  keepIds: string[];
  files: File[];
  /** true once the user changed anything (forms omit keep_attachments otherwise). */
  dirty: boolean;
}

/**
 * Image picker for entity forms (meetups, meals, blogs).
 * Shows existing images (remove / make main) and new uploads with previews.
 * The first image is the main/cover image everywhere in the UI.
 */
@Component({
  selector: 'app-attachments-editor',
  standalone: true,
  template: `
    <div>
      <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
        @for (m of kept(); track m.mediaId; let i = $index) {
          <figure class="relative group aspect-square rounded-xl overflow-hidden border border-neutral-200 bg-neutral-50">
            @if (m.type === 'video') {
              <video [src]="url(m)" class="w-full h-full object-cover" muted></video>
            } @else {
              <img [src]="url(m)" alt="" class="w-full h-full object-cover" />
            }
            @if (i === 0) {
              <span class="absolute top-1 start-1 text-[10px] px-2 py-0.5 rounded-full bg-primary-700 text-white">الرئيسية</span>
            }
            <div class="absolute inset-x-0 bottom-0 flex justify-between p-1 bg-black/40 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition">
              @if (i !== 0) {
                <button type="button" (click)="makeMain(i)" class="text-white text-xs px-1" title="اجعلها الصورة الرئيسية">
                  <i class="fas fa-star"></i>
                </button>
              } @else { <span></span> }
              <button type="button" (click)="removeExisting(i)" class="text-white text-xs px-1" title="حذف الصورة" aria-label="حذف الصورة">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </figure>
        }
        @for (p of previews(); track p; let i = $index) {
          <figure class="relative aspect-square rounded-xl overflow-hidden border-2 border-dashed border-primary-300">
            <img [src]="p" alt="" class="w-full h-full object-cover" />
            <span class="absolute top-1 start-1 text-[10px] px-2 py-0.5 rounded-full bg-secondary-500 text-white">جديدة</span>
            <button type="button" (click)="removeNew(i)" class="absolute bottom-1 end-1 w-6 h-6 rounded-full bg-black/60 text-white text-xs" aria-label="إزالة">
              <i class="fas fa-xmark"></i>
            </button>
          </figure>
        }
        @if (remaining() > 0) {
          <label class="aspect-square rounded-xl border-2 border-dashed border-neutral-300 hover:border-primary-500 flex flex-col items-center justify-center gap-1 cursor-pointer text-primary-600 text-sm">
            <i class="fas fa-plus text-xl"></i>
            <span>إضافة صور</span>
            <input type="file" class="hidden" [accept]="accept()" multiple (change)="onPick($event)" />
          </label>
        }
      </div>
      <p class="mt-2 text-xs text-primary-500">
        حتى {{ max() }} صور. الصورة الأولى هي الصورة الرئيسية.
        @if (removedCount() > 0) { <span class="text-red-600">سيتم حذف {{ removedCount() }} صورة عند الحفظ.</span> }
      </p>
    </div>`,
})
export class AttachmentsEditorComponent implements OnDestroy {
  existing = input<MediaRef[] | null | undefined>([]);
  max = input(10);
  accept = input('image/*');
  changed = output<AttachmentChanges>();

  kept = signal<MediaRef[]>([]);
  files = signal<File[]>([]);
  previews = signal<string[]>([]);
  private dirty = false;

  private original = computed(() => (this.existing() ?? []).filter(m => !!m.mediaId));
  remaining = computed(() => this.max() - this.kept().length - this.files().length);
  removedCount = computed(() => this.original().length - this.kept().length);

  constructor() {
    // reset when the entity being edited changes
    effect(() => {
      const list = this.original();
      untracked(() => {
        this.kept.set([...list]);
        this.setFiles([]);
        this.dirty = false;
      });
    });
  }

  url(m: MediaRef): string {
    return mediaUrl(m);
  }

  onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    const allowImagesOnly = this.accept().startsWith('image');
    const picked = Array.from(input.files ?? []).filter(f => !allowImagesOnly || f.type.startsWith('image/'));
    input.value = '';
    this.setFiles([...this.files(), ...picked].slice(0, this.files().length + Math.max(this.remaining(), 0)));
    this.emit();
  }

  removeNew(i: number): void {
    this.setFiles(this.files().filter((_, idx) => idx !== i));
    this.emit();
  }

  removeExisting(i: number): void {
    this.kept.set(this.kept().filter((_, idx) => idx !== i));
    this.emit();
  }

  makeMain(i: number): void {
    const list = [...this.kept()];
    const [m] = list.splice(i, 1);
    this.kept.set([m, ...list]);
    this.emit();
  }

  /** Current state, for forms that read instead of listening. */
  value(): AttachmentChanges {
    return { keepIds: this.kept().map(m => String(m.mediaId)), files: this.files(), dirty: this.dirty };
  }

  private emit(): void {
    this.dirty = true;
    this.changed.emit(this.value());
  }

  private setFiles(files: File[]): void {
    this.previews().forEach(u => URL.revokeObjectURL(u));
    this.files.set(files);
    this.previews.set(files.map(f => URL.createObjectURL(f)));
  }

  ngOnDestroy(): void {
    this.previews().forEach(u => URL.revokeObjectURL(u));
  }
}
