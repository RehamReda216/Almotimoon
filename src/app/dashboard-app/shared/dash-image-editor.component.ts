import { ChangeDetectionStrategy, Component, OnDestroy, effect, input, model, output, signal, untracked } from '@angular/core';
import { Observable, of } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { MediaRef } from '../../libs/models/api.models';
import { ButtonComponent } from '../../libs/ui/design/buttons/button.component';
import { DialogComponent } from '../../libs/ui/design/dialog/dialog.component';
import { IconComponent } from '../../libs/ui/design/icons/icon.component';
import { mediaUrl } from '../../libs/utils/format';

export type EditorItem = { kind: 'existing'; ref: MediaRef } | { kind: 'new'; file: File; preview: string };

/** Sends the editor's ordered list with `keep_attachments` (+ a second call when a new upload must come first). */
export type AttachmentUpdater = (keepIds: string[], files: File[]) => Observable<{ attachments?: MediaRef[] } | null | undefined>;

export function saveAttachmentOrder(items: EditorItem[], update: AttachmentUpdater): Observable<MediaRef[]> {
  const existing = items.filter((i): i is Extract<EditorItem, { kind: 'existing' }> => i.kind === 'existing');
  const files = items.filter((i): i is Extract<EditorItem, { kind: 'new' }> => i.kind === 'new').map(i => i.file);
  const keepIds = existing.map(i => String(i.ref.mediaId ?? i.ref._id ?? ''));
  return update(keepIds, files).pipe(
    switchMap(res => {
      const saved = res?.attachments ?? [];
      // server order = kept (in order) then new uploads (in order); reorder when the user put a new image before an old one
      const addedIds = saved.slice(existing.length).map(a => String(a.mediaId ?? a._id ?? ''));
      let n = 0;
      const desired = items.map(i => (i.kind === 'existing' ? String(i.ref.mediaId ?? i.ref._id ?? '') : addedIds[n++]));
      const current = saved.map(a => String(a.mediaId ?? a._id ?? ''));
      if (!files.length || desired.some(id => !id) || desired.join() === current.join()) return of(saved);
      return update(desired, []).pipe(map(r => r?.attachments ?? saved));
    }),
  );
}

/**
 * Image list editor in a dialog ("تعديل الصورة" for meetup covers, "تعديل كراوسيل الصور" for blogs).
 * The first image is the cover. Add, remove, move, make cover; emits the ordered list on save.
 */
@Component({
  selector: 'dash-image-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, ButtonComponent, IconComponent],
  template: `
    <app-dialog [(open)]="open" size="lg" [eyebrow]="eyebrow()" [title]="title()" [subtitle]="subtitle()">
      <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="الصور">
        @for (it of items(); track $index; let i = $index; let first = $first; let last = $last) {
          <li class="group relative aspect-[4/3] overflow-hidden rounded-2xl border-[0.67px] border-[rgba(55,98,77,0.09)] bg-white">
            <img [src]="src(it)" [alt]="'صورة ' + (i + 1)" class="h-full w-full object-cover" />
            @if (first) {
              <span class="absolute right-2 top-2 rounded-full bg-primary-700 px-2.5 py-0.5 text-[10px] font-bold text-white">{{ coverLabel() }}</span>
            } @else if (it.kind === 'new') {
              <span class="absolute right-2 top-2 rounded-full bg-secondary-400 px-2.5 py-0.5 text-[10px] font-bold text-ink">جديدة</span>
            }
            <div class="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/60 to-transparent p-2">
              <div class="flex gap-1">
                <button type="button" class="ctl" [disabled]="first" (click)="move(i, -1)" aria-label="تقديم"><app-icon name="chevron-right" [size]="14" [stroke]="2" /></button>
                <button type="button" class="ctl" [disabled]="last" (click)="move(i, 1)" aria-label="تأخير"><app-icon name="chevron-left" [size]="14" [stroke]="2" /></button>
              </div>
              <div class="flex gap-1">
                @if (!first) {
                  <button type="button" class="ctl !w-auto px-2 text-[10px] font-bold" (click)="makeCover(i)">{{ makeCoverLabel() }}</button>
                }
                <button type="button" class="ctl hover:!bg-[#E53935]" (click)="remove(i)" aria-label="حذف الصورة"><app-icon name="trash" [size]="14" /></button>
              </div>
            </div>
          </li>
        }
        @if (items().length < max()) {
          <li>
            <label class="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-primary-200 bg-[#FAF9F4] text-[12px] font-bold text-primary-600 transition hover:border-primary-400 hover:bg-primary-50">
              <app-icon name="cloud-arrow-up" [size]="26" />
              <span>إضافة صور</span>
              <span class="text-[10px] font-medium text-[#7A9E8A]">JPG / PNG / WEBP · حتى 5 MB</span>
              <input type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" multiple (change)="pick($event)" />
            </label>
          </li>
        }
      </ul>
      @if (warning()) { <p class="mt-3 text-[12px] text-[#A44A45]" role="alert">{{ warning() }}</p> }
      <div dialogFooter class="mt-6 flex flex-wrap gap-3">
        <button appBtn type="button" size="md" [loading]="saving()" [disabled]="!dirty() || (required() && !items().length)" (click)="emitSave()">حفظ التغييرات</button>
        <button appBtn="outline" type="button" size="md" (click)="open.set(false)">إلغاء</button>
      </div>
    </app-dialog>
  `,
  styles: [`
    .ctl { display: grid; place-items: center; height: 28px; width: 28px; border-radius: 9999px; background: rgba(255,255,255,.22); color: #fff; backdrop-filter: blur(8px); transition: background .15s; }
    .ctl:hover:not(:disabled) { background: rgba(255,255,255,.4); }
    .ctl:disabled { opacity: .35; }
  `],
})
export class DashImageEditorComponent implements OnDestroy {
  open = model(false);
  attachments = input<MediaRef[]>([]);
  title = input('تعديل الصور');
  eyebrow = input('');
  subtitle = input('');
  coverLabel = input('الغلاف');
  makeCoverLabel = input('اجعلها الغلاف');
  max = input(20);
  required = input(false);
  saving = input(false);
  save = output<EditorItem[]>();

  items = signal<EditorItem[]>([]);
  dirty = signal(false);
  warning = signal('');
  private previews: string[] = [];

  constructor() {
    effect(() => {
      if (this.open()) {
        const refs = this.attachments();
        untracked(() => {
          this.revoke();
          this.items.set(refs.filter(r => !r.type || r.type === 'image').map(ref => ({ kind: 'existing' as const, ref })));
          this.dirty.set(false);
          this.warning.set('');
        });
      }
    });
  }

  src(it: EditorItem): string {
    return it.kind === 'existing' ? mediaUrl(it.ref) : it.preview;
  }

  pick(e: Event): void {
    const input = e.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    this.warning.set('');
    const ok = files.filter(f => /^image\/(jpeg|png|webp)$/.test(f.type) && f.size <= 5 * 1024 * 1024);
    if (ok.length < files.length) this.warning.set('تم تجاهل بعض الملفات (النوع غير مدعوم أو الحجم أكبر من 5 MB).');
    const room = this.max() - this.items().length;
    const added = ok.slice(0, room).map(file => {
      const preview = URL.createObjectURL(file);
      this.previews.push(preview);
      return { kind: 'new' as const, file, preview };
    });
    if (!added.length) return;
    this.items.update(list => [...list, ...added]);
    this.dirty.set(true);
  }

  move(i: number, d: number): void {
    this.items.update(list => {
      const next = [...list];
      const j = i + d;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    this.dirty.set(true);
  }

  makeCover(i: number): void {
    this.items.update(list => [list[i], ...list.filter((_, k) => k !== i)]);
    this.dirty.set(true);
  }

  remove(i: number): void {
    this.items.update(list => list.filter((_, k) => k !== i));
    this.dirty.set(true);
  }

  emitSave(): void {
    this.save.emit(this.items());
  }

  private revoke(): void {
    this.previews.forEach(p => URL.revokeObjectURL(p));
    this.previews = [];
  }

  ngOnDestroy(): void {
    this.revoke();
  }
}
