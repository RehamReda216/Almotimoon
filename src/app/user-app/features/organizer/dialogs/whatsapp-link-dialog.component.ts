import { ChangeDetectionStrategy, Component, effect, inject, model, output, signal, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { SettingsService } from '../../../../libs/services/api/community.services';
import { DialogComponent, IconComponent, NotifyService, SkeletonComponent } from '../../../../libs/ui/design';
import { AppError } from '../../../../libs/utils/errors';
import { ORG_ERROR, ORG_INPUT, ORG_INVALID, ORG_PRIMARY_BTN } from './org-dialog.styles';

/**
 * "تعديل رابط الواتساب العام" (org-c-frame317 menu item). No Figma frame: built in the org-d5 / org-d1 language
 * (dialog look, 11px label, 40px field, full-width 51px green button).
 *   <app-whatsapp-link-dialog [(open)]="waOpen" (saved)="..." />
 */
@Component({
  selector: 'app-whatsapp-link-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DialogComponent, IconComponent, SkeletonComponent],
  template: `
    <app-dialog [(open)]="open" look="dialog" title="تعديل رابط الواتساب العام">
      <form id="org-wa-form" class="flex flex-col pt-4" (ngSubmit)="save()" novalidate>
        <p class="text-[10px] leading-[18px] text-muted">يظهر هذا الرابط للمتطوعين للتواصل مع الفريق عبر واتساب (مثل رابط مجموعة أو wa.me).</p>
        <label for="org-wa-url" class="pb-[7px] pt-4 text-[11px] font-medium leading-4 text-primary-700">رابط الواتساب</label>
        @if (loading()) {
          <app-skeleton class="h-10 w-full rounded-lg" />
        } @else {
          <input id="org-wa-url" type="url" dir="ltr" autocomplete="url" [formControl]="url" placeholder="https://chat.whatsapp.com/..."
            [class]="inputCls() + ' text-left'" />
          @if (url.invalid && (url.touched || url.dirty)) { <p [class]="err">الرابط غير صحيح (يبدأ بـ https://)</p> }
        }
        @if (error()) { <p class="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] text-danger-text" role="alert">{{ error() }}</p> }
      </form>
      <div dialogFooter class="pt-[14px]">
        <button type="submit" form="org-wa-form" [class]="primaryBtn + ' w-full'" [disabled]="saving() || loading()" [attr.aria-busy]="saving()">
          <span>حفظ الرابط</span>
          @if (saving()) { <span class="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> }
          @else { <app-icon name="check" [size]="20" /> }
        </button>
      </div>
    </app-dialog>
  `,
})
export class WhatsappLinkDialogComponent {
  private settings = inject(SettingsService);
  private notify = inject(NotifyService);

  open = model(false);
  saved = output<string>();

  protected readonly primaryBtn = ORG_PRIMARY_BTN;
  protected readonly err = ORG_ERROR;
  url = new FormControl('', { nonNullable: true, validators: [Validators.pattern(/^https?:\/\/\S+$/i), Validators.maxLength(500)] });
  loading = signal(false);
  saving = signal(false);
  error = signal('');

  constructor() {
    effect(() => {
      if (this.open()) untracked(() => this.load());
    });
  }

  inputCls(): string {
    return ORG_INPUT + (this.url.invalid && (this.url.touched || this.url.dirty) ? ' ' + ORG_INVALID : '');
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');
    this.url.reset('');
    this.settings.public().subscribe({
      next: s => {
        this.url.reset(s?.whatsapp_url ?? '');
        this.loading.set(false);
      },
      error: (e: AppError) => {
        this.error.set(e?.message || 'تعذر تحميل الرابط الحالي');
        this.loading.set(false);
      },
    });
  }

  save(): void {
    this.url.markAsTouched();
    if (this.url.invalid || this.saving()) return;
    const value = this.url.value.trim();
    this.saving.set(true);
    this.error.set('');
    this.settings.update({ whatsapp_url: value }).subscribe({
      next: () => {
        this.saving.set(false);
        this.notify.success('تم حفظ رابط الواتساب');
        this.saved.emit(value);
        this.open.set(false);
      },
      error: (e: AppError) => {
        this.saving.set(false);
        this.error.set(e?.message || 'تعذر حفظ الرابط');
      },
    });
  }
}
