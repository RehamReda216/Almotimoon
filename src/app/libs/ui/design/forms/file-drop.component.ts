import { ChangeDetectionStrategy, Component, OnDestroy, booleanAttribute, computed, input, signal } from '@angular/core';
import { IconComponent } from '../icons/icon.component';
import { DsControlBase } from './control-base';
import { FieldFrameComponent } from './field-frame.component';

interface Preview {
  file: File;
  url: string | null;
}

/**
 * Drag & drop file zone with image previews. Value: File[] (also when multiple=false, max one item).
 *   <app-file-drop formControlName="cover" label="صورة الغلاف" accept="image/*" [maxSizeMb]="5" />
 *   <app-file-drop formControlName="docs" multiple accept="image/*,application/pdf" title="صور البطاقة (أمام / خلف)" />
 */
@Component({
  selector: 'app-file-drop',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FieldFrameComponent, IconComponent],
  template: `
    <app-field-frame [label]="label()" [for]="id" [required]="showAsterisk()" [hint]="hint()" [error]="localError() || errorText()" [variant]="variant()">
      <label [attr.for]="id"
        class="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center transition"
        [class]="dragging() ? 'border-primary-600 bg-primary-50' : (localError() || hasError()) ? 'border-danger bg-page' : 'border-primary-300 bg-page hover:border-primary-600 hover:bg-primary-50/60'"
        [class.opacity-60]="isDisabled()"
        (dragover)="onDragOver($event)" (dragleave)="dragging.set(false)" (drop)="onDrop($event)">
        <span class="grid h-12 w-12 place-items-center rounded-full bg-primary-50 text-primary-700">
          <app-icon name="cloud-arrow-up" [size]="26" />
        </span>
        <span class="text-[14px] font-bold text-ink">{{ title() }}</span>
        <span class="text-[12px] text-primary-500">{{ subtitle() }}</span>
        <input [id]="id" type="file" class="sr-only" [attr.accept]="accept() || null" [multiple]="multiple()"
          [disabled]="isDisabled()" (change)="onPick($event)" (blur)="markTouched()" />
      </label>
      @if (previews().length) {
        <ul class="mt-3 flex flex-wrap gap-3">
          @for (p of previews(); track p.url ?? p.file.name; let i = $index) {
            <li class="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border-[0.67px] border-line bg-white">
              @if (p.url) {
                <img [src]="p.url" [alt]="p.file.name" class="h-full w-full object-cover" />
              } @else {
                <span class="flex flex-col items-center gap-1 px-1 text-[10px] text-ink">
                  <app-icon name="document" [size]="22" class="text-primary-700" />
                  <span class="line-clamp-2 break-all">{{ p.file.name }}</span>
                </span>
              }
              <button type="button" class="absolute end-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-danger shadow"
                [attr.aria-label]="'إزالة ' + p.file.name" (click)="remove(i)">
                <app-icon name="x-mark" [size]="14" [stroke]="2" />
              </button>
            </li>
          }
        </ul>
      }
    </app-field-frame>
  `,
})
export class FileDropComponent extends DsControlBase<File[]> implements OnDestroy {
  accept = input('');
  multiple = input(false, { transform: booleanAttribute });
  maxSizeMb = input(10);
  maxFiles = input(10);
  title = input('اسحب الملف هنا أو اضغط للاختيار');
  subtitle = input('PNG أو JPG أو PDF');

  dragging = signal(false);
  localError = signal<string | null>(null);
  private urls = new Map<File, string>();

  previews = computed<Preview[]>(() =>
    (this.value() ?? []).map(file => ({ file, url: file.type.startsWith('image/') ? this.urlFor(file) : null })),
  );

  private urlFor(file: File): string {
    let u = this.urls.get(file);
    if (!u) {
      u = URL.createObjectURL(file);
      this.urls.set(file, u);
    }
    return u;
  }

  onDragOver(e: DragEvent): void {
    e.preventDefault();
    if (!this.isDisabled()) this.dragging.set(true);
  }

  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.dragging.set(false);
    if (this.isDisabled()) return;
    this.add(Array.from(e.dataTransfer?.files ?? []));
  }

  onPick(e: Event): void {
    const input = e.target as HTMLInputElement;
    this.add(Array.from(input.files ?? []));
    input.value = '';
  }

  private matchesAccept(f: File): boolean {
    const acc = this.accept().split(',').map(s => s.trim()).filter(Boolean);
    if (!acc.length) return true;
    return acc.some(a => (a.endsWith('/*') ? f.type.startsWith(a.slice(0, -1)) : a.startsWith('.') ? f.name.toLowerCase().endsWith(a) : f.type === a));
  }

  private add(files: File[]): void {
    this.localError.set(null);
    const max = this.maxSizeMb() * 1024 * 1024;
    const ok = files.filter(f => {
      if (!this.matchesAccept(f)) {
        this.localError.set('نوع الملف غير مدعوم');
        return false;
      }
      if (f.size > max) {
        this.localError.set(`حجم الملف أكبر من ${this.maxSizeMb()} ميجابايت`);
        return false;
      }
      return true;
    });
    if (!ok.length) return;
    const next = this.multiple() ? [...(this.value() ?? []), ...ok].slice(0, this.maxFiles()) : [ok[0]];
    this.setValue(next);
    this.markTouched();
  }

  remove(i: number): void {
    const list = [...(this.value() ?? [])];
    const [gone] = list.splice(i, 1);
    const u = gone && this.urls.get(gone);
    if (u) {
      URL.revokeObjectURL(u);
      this.urls.delete(gone);
    }
    this.setValue(list);
  }

  ngOnDestroy(): void {
    this.urls.forEach(u => URL.revokeObjectURL(u));
  }
}
