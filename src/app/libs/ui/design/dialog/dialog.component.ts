import {
  ChangeDetectionStrategy, Component, ElementRef, OnDestroy, booleanAttribute, computed, effect, inject, input, model, output, viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { IconComponent } from '../icons/icon.component';
import { uniqueId } from '../forms/control-base';

export type DialogSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';
const WIDTHS: Record<DialogSize, string> = {
  sm: 'sm:max-w-[522px]', // vol-modal-a (ModalShell)
  md: 'sm:max-w-[590px]', // org-d4 / org-d8 confirm dialogs
  lg: 'sm:max-w-[800px]', // signup-dialog
  xl: 'sm:max-w-[1120px]', // feedback-modal-1 (two-column application)
  full: 'sm:max-w-[calc(100vw-48px)]',
};

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Modal shell: overlay, centred panel, close X, header slots, scrollable body, focus trap, ESC to close,
 * full-width on mobile. Two looks:
 *  - look="modal"  (default, vol-modal-a): 28px padding, r24, eyebrow + title + subtitle, X on the left
 *  - look="dialog" (org-d4 / org-d8): 28/34px padding, r20, title 24px medium, big X (32px)
 *
 *   <app-dialog [(open)]="showGuide" eyebrow="قبل أن تبدأ" title="دليل المتطوع السريع"
 *               subtitle="خطوات بسيطة تساعدك على خوض تجربة تطوعية ناجحة." size="sm">
 *     ...body...
 *     <div dialogFooter><button appBtn block (click)="showGuide.set(false)">فهمت، لنبدأ معًا</button></div>
 *   </app-dialog>
 * Slots: [dialogIcon] (above the title), [dialogHeader] (replaces the whole header), default body, [dialogFooter].
 * `bare` removes padding/header so you can build a custom layout (e.g. the two-column application modal).
 */
@Component({
  selector: 'app-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    @if (open()) {
      <div class="fixed inset-0 z-[1000] flex items-end justify-center bg-[#1E2D23]/40 backdrop-blur-[2px] animate-fade-in sm:items-center sm:p-6"
        (mousedown)="onBackdrop($event)">
        <div #panel role="dialog" aria-modal="true" [attr.aria-labelledby]="title() ? titleId : null" [attr.aria-label]="title() ? null : ariaLabel() || null"
          [attr.aria-describedby]="subtitle() ? titleId + '-sub' : null" tabindex="-1" (keydown)="onKey($event)"
          [class]="panelClasses()">
          @if (!bare()) {
            <ng-content select="[dialogHeader]" />
            @if (title() || eyebrow() || subtitle()) {
              <header class="relative flex shrink-0 flex-col items-start pe-12" [class.mb-[22px]]="look() === 'modal'" [class.mb-2]="look() === 'dialog'">
                <ng-content select="[dialogIcon]" />
                @if (eyebrow()) { <p class="text-[11.52px] font-bold leading-[17px] text-primary-600">{{ eyebrow() }}</p> }
                @if (title()) {
                  <h2 [id]="titleId" [class]="look() === 'dialog' ? 'text-[24px] font-medium leading-9 text-primary-700' : 'pt-1.5 text-[21.6px] font-bold leading-8 text-ink'">{{ title() }}</h2>
                }
                @if (subtitle()) { <p [id]="titleId + '-sub'" class="pt-1.5 text-[13.76px] leading-[25px] text-primary-500">{{ subtitle() }}</p> }
              </header>
            }
          }
          @if (closable()) {
            <button type="button" class="absolute grid place-items-center rounded-full text-primary-700 transition hover:bg-primary-50 focus-visible:ring-[3px] focus-visible:ring-primary-200"
              [class]="closeClasses()" aria-label="إغلاق" (click)="close()">
              @switch (closeStyle()) {
                @case ('soft') { <app-icon name="close-badge" [size]="40" /> }
                @case ('round') { <app-icon name="close-round" [size]="35" /> }
                @default { <app-icon [name]="look() === 'dialog' ? 'x-circle-lg' : 'x-circle'" [size]="look() === 'dialog' ? 32 : 24" /> }
              }
            </button>
          }
          <div class="scrollbar-thin min-h-0 flex-1 overflow-y-auto" [class.-mx-1]="!bare()" [class.px-1]="!bare()">
            <ng-content />
          </div>
          <ng-content select="[dialogFooter]" />
        </div>
      </div>
    }
  `,
})
export class DialogComponent implements OnDestroy {
  private doc = inject(DOCUMENT);
  open = model(false);
  title = input('');
  eyebrow = input('');
  subtitle = input('');
  ariaLabel = input('');
  size = input<DialogSize>('md');
  look = input<'modal' | 'dialog'>('modal');
  closeStyle = input<'circle' | 'soft' | 'round'>('circle');
  closable = input(true, { transform: booleanAttribute });
  /** Close on ESC / backdrop click. */
  dismissible = input(true, { transform: booleanAttribute });
  bare = input(false, { transform: booleanAttribute });
  panelClass = input('');
  closed = output<void>();

  readonly titleId = uniqueId('dlg');
  private panel = viewChild<ElementRef<HTMLElement>>('panel');
  private returnFocus: HTMLElement | null = null;

  panelClasses = computed(() =>
    [
      'relative flex w-full max-h-[92vh] flex-col overflow-hidden bg-page outline-none animate-dialog-in',
      'rounded-t-3xl sm:rounded-3xl',
      WIDTHS[this.size()],
      this.bare() ? '' : this.look() === 'dialog' ? 'px-5 pb-8 pt-7 sm:px-[34px] sm:pb-[34px] sm:pt-7' : 'p-5 sm:p-7',
      this.look() === 'dialog' ? 'sm:rounded-20 shadow-dialog' : 'border-[0.67px] border-line-soft/95 shadow-modal',
      this.panelClass(),
    ].join(' '),
  );
  closeClasses = computed(() => {
    if (this.bare()) return 'top-4 end-4 z-10';
    return this.look() === 'dialog' ? 'top-7 end-5 sm:end-[34px]' : 'top-5 end-5 sm:top-7 sm:end-7';
  });

  constructor() {
    effect(() => {
      if (this.open()) {
        this.returnFocus = this.doc.activeElement as HTMLElement | null;
        this.doc.body.style.overflow = 'hidden';
        setTimeout(() => this.focusFirst());
      } else {
        this.release();
      }
    });
  }

  private focusFirst(): void {
    const panel = this.panel()?.nativeElement;
    if (!panel) return;
    const auto = panel.querySelector<HTMLElement>('[autofocus],[dialogInitialFocus]');
    const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
    // prefer the first control in the body over the close button
    (auto ?? items.find(el => el.getAttribute('aria-label') !== 'إغلاق') ?? items[0] ?? panel).focus();
  }

  private release(): void {
    this.doc.body.style.overflow = '';
    if (this.returnFocus && this.doc.contains(this.returnFocus)) this.returnFocus.focus();
    this.returnFocus = null;
  }

  close(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.closed.emit();
  }

  onBackdrop(e: MouseEvent): void {
    if (this.dismissible() && e.target === e.currentTarget) this.close();
  }

  onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape' && this.dismissible()) {
      e.stopPropagation();
      this.close();
      return;
    }
    if (e.key !== 'Tab') return;
    const panel = this.panel()?.nativeElement;
    if (!panel) return;
    const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && this.doc.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && this.doc.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  ngOnDestroy(): void {
    if (this.open()) this.release();
  }
}
