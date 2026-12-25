import { Component, Injectable, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface ConfirmRequest {
  title: string;
  message: string;
  confirmText: string;
  danger: boolean;
  /** When set, the dialog shows a textarea and resolves with its value. */
  prompt?: { label: string; required: boolean };
  resolve: (value: string | null) => void;
}

/**
 * Promise-based confirm / prompt dialog.
 *   if (await confirm.ask({ message: 'حذف الوجبة؟', danger: true })) { ... }
 *   const reason = await confirm.prompt({ message: 'سبب الرفض', label: 'السبب' }); // null if cancelled
 * <app-confirm-host /> is rendered once in AppComponent.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly current = signal<ConfirmRequest | null>(null);

  ask(opts: { message: string; title?: string; confirmText?: string; danger?: boolean }): Promise<boolean> {
    return new Promise(resolve => {
      this.current.set({
        title: opts.title ?? 'تأكيد',
        message: opts.message,
        confirmText: opts.confirmText ?? 'تأكيد',
        danger: opts.danger ?? false,
        resolve: v => resolve(v !== null),
      });
    });
  }

  prompt(opts: { message: string; label: string; title?: string; confirmText?: string; required?: boolean; danger?: boolean }): Promise<string | null> {
    return new Promise(resolve => {
      this.current.set({
        title: opts.title ?? 'تأكيد',
        message: opts.message,
        confirmText: opts.confirmText ?? 'تأكيد',
        danger: opts.danger ?? false,
        prompt: { label: opts.label, required: opts.required ?? false },
        resolve,
      });
    });
  }

  close(value: string | null): void {
    this.current()?.resolve(value);
    this.current.set(null);
  }
}

@Component({
  selector: 'app-confirm-host',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (confirm.current(); as req) {
      <div class="fixed inset-0 z-[1100] flex items-center justify-center bg-black/40 p-4" (click)="confirm.close(null)">
        <div class="bg-secondary-50 w-full max-w-md rounded-3xl shadow-custom p-6" role="alertdialog" (click)="$event.stopPropagation()">
          <h2 class="text-xl font-bold text-primary-800 mb-3">{{ req.title }}</h2>
          <p class="text-primary-700 mb-4 whitespace-pre-line">{{ req.message }}</p>
          @if (req.prompt) {
            <label class="block text-sm text-primary-700 mb-1">{{ req.prompt.label }}</label>
            <textarea rows="3" [(ngModel)]="text" class="w-full rounded-xl border border-secondary-300 bg-white p-3 focus:border-primary-600 focus:ring-0"></textarea>
          }
          <div class="flex justify-end gap-3 mt-6">
            <button type="button" class="px-5 py-2 rounded-xl border border-primary-700 text-primary-700" (click)="confirm.close(null); text = ''">إلغاء</button>
            <button type="button" class="px-5 py-2 rounded-xl text-white disabled:opacity-50"
              [class.bg-red-600]="req.danger" [class.bg-primary-800]="!req.danger"
              [disabled]="req.prompt?.required && !text.trim()"
              (click)="confirm.close(text.trim()); text = ''">{{ req.confirmText }}</button>
          </div>
        </div>
      </div>
    }`,
})
export class ConfirmHostComponent {
  confirm = inject(ConfirmService);
  text = '';
}
