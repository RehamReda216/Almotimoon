import { ChangeDetectionStrategy, Component, Injectable, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from './design/buttons/button.component';
import { DialogComponent } from './design/dialog/dialog.component';
import { IconComponent } from './design/icons/icon.component';

/** Icon shown in the round badge of a confirm dialog (org-d4 "!", org-d8 check, org-d6 user-x). */
export type ConfirmIcon = 'alert' | 'check' | 'user-x' | 'info' | 'none';

export interface ConfirmOptions {
  /** Main question, e.g. "هل أنت متأكدة من إلغاء التجمع؟" */
  message: string;
  /** Dialog title (top right), e.g. "إلغاء التجمع". Default "تأكيد". */
  title?: string;
  /** Small grey line under the question. */
  description?: string;
  confirmText?: string;
  cancelText?: string;
  /** Red confirm button (#A7554E) and "!" badge. */
  danger?: boolean;
  icon?: ConfirmIcon;
}

export interface PromptOptions extends ConfirmOptions {
  label: string;
  placeholder?: string;
  required?: boolean;
}

export interface SuccessOptions {
  title: string;
  message?: string;
  /** Primary button text (signup-sec3 "ابدأ الآن"). Omit for the badge-only variant (vol-edit-success). */
  actionText?: string;
  /** Small link under the button ("العودة للصفحة الرئيسية"). */
  secondaryText?: string;
  /** 'badge' = scalloped gradient star (vol-edit-success), 'simple' = check in a ring (signup-sec3). */
  variant?: 'badge' | 'simple';
  /** Auto close after N ms (badge variant without a button defaults to 2500, 0 = never). */
  autoCloseMs?: number;
}

export type SuccessResult = 'action' | 'secondary' | null;

type Request =
  | { kind: 'confirm'; opts: ConfirmOptions; prompt?: PromptOptions; resolve: (v: string | null) => void }
  | { kind: 'success'; opts: SuccessOptions; resolve: (v: SuccessResult) => void };

/**
 * Promise-based dialogs, rendered by <app-confirm-host /> (placed once in AppComponent).
 *   if (await confirm.ask({ title: 'إلغاء التجمع', message: 'هل أنت متأكدة من إلغاء التجمع؟',
 *        description: 'سيتم تحديث حالة التجمع ولن يتمكن المتطوعون من التسجيل.', confirmText: 'متابعة الإلغاء', cancelText: 'تراجع', danger: true })) { ... }
 *   const reason = await confirm.prompt({ message: 'سبب الرفض', label: 'السبب', required: true }); // null if cancelled
 *   await confirm.success({ title: 'تم تعديل بياناتك بنجاح' });                       // vol-edit-success
 *   const r = await confirm.success({ title: 'تم التسجيل بنجاح!', message: '…', actionText: 'ابدأ الآن',
 *        secondaryText: 'العودة للصفحة الرئيسية', variant: 'simple' });             // signup-sec3 → 'action' | 'secondary' | null
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly current = signal<Request | null>(null);

  ask(opts: ConfirmOptions): Promise<boolean> {
    return new Promise(resolve => {
      this.settle();
      this.current.set({ kind: 'confirm', opts, resolve: v => resolve(v !== null) });
    });
  }

  prompt(opts: PromptOptions): Promise<string | null> {
    return new Promise(resolve => {
      this.settle();
      this.current.set({ kind: 'confirm', opts, prompt: opts, resolve });
    });
  }

  success(opts: SuccessOptions): Promise<SuccessResult> {
    return new Promise(resolve => {
      this.settle();
      const req: Request = { kind: 'success', opts, resolve };
      this.current.set(req);
      const ms = opts.autoCloseMs ?? ((opts.variant ?? 'badge') === 'badge' && !opts.actionText ? 2500 : 0);
      if (ms > 0) setTimeout(() => this.current() === req && this.closeSuccess(null), ms);
    });
  }

  /** Resolve a confirm/prompt dialog. `value` null = cancelled. */
  close(value: string | null): void {
    const req = this.current();
    if (req?.kind === 'confirm') req.resolve(value);
    this.current.set(null);
  }

  closeSuccess(value: SuccessResult): void {
    const req = this.current();
    if (req?.kind === 'success') req.resolve(value);
    this.current.set(null);
  }

  /** A new dialog replaces an open one: cancel the old promise. */
  private settle(): void {
    const req = this.current();
    if (!req) return;
    req.resolve(null);
    this.current.set(null);
  }
}

/** Alias with a more general name for new code. */
export { ConfirmService as DialogService };

@Component({
  selector: 'app-confirm-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DialogComponent, ButtonComponent, IconComponent],
  template: `
    @if (confirmReq(); as req) {
      <app-dialog [open]="true" (openChange)="!$event && cancel()" look="dialog" size="md" [title]="req.opts.title ?? 'تأكيد'">
        <div class="flex flex-col items-center pb-2.5 pt-8 text-center">
          @switch (iconFor(req.opts)) {
            @case ('alert') {
              <span class="grid h-[58px] w-[58px] place-items-center rounded-full bg-danger-soft text-[28px] leading-[42px] text-danger" aria-hidden="true">!</span>
            }
            @case ('user-x') { <app-icon name="user-x-badge" [size]="60" /> }
            @case ('check') { <app-icon name="check-circle-filled" [size]="56" /> }
            @case ('info') {
              <span class="grid h-[58px] w-[58px] place-items-center rounded-full bg-primary-50 text-primary-700"><app-icon name="information-circle" [size]="30" /></span>
            }
          }
          <h3 class="mt-2.5 whitespace-pre-line text-[18px] leading-[27px] text-primary-700">{{ req.opts.message }}</h3>
          @if (req.opts.description) { <p class="text-caption text-muted">{{ req.opts.description }}</p> }
          @if (req.prompt; as p) {
            <label class="mt-5 block w-full text-right">
              <span class="mb-2 block text-field-label text-ink">{{ p.label }}@if (p.required) {<span class="text-danger"> *</span>}</span>
              <textarea rows="3" [(ngModel)]="text" [attr.placeholder]="p.placeholder ?? null"
                class="block w-full resize-y rounded-xl border-[0.67px] border-line-input bg-white px-3.5 py-3 text-field text-ink placeholder:text-primary-500 focus:border-primary-700 focus:outline-none focus:ring-[3px] focus:ring-primary-100"></textarea>
            </label>
          }
        </div>
        <div dialogFooter class="flex flex-wrap items-stretch justify-center gap-2.5 pt-[25px]">
          <button appBtn="outline" size="sm" class="!min-h-[47px] !rounded-lg !px-[22px] !text-[16px] !font-normal" (click)="cancel()">{{ req.opts.cancelText ?? 'تراجع' }}</button>
          <button [appBtn]="req.opts.danger ? 'danger' : 'success'" size="sm"
            class="!min-h-[47px] !rounded-lg !px-[22px] !text-[16px] !font-normal"
            [disabled]="!!req.prompt?.required && !text.trim()" (click)="accept()">
            @if (iconFor(req.opts) === 'check') { <app-icon name="check-badge-btn" [size]="17" /> }
            {{ req.opts.confirmText ?? 'تأكيد' }}
          </button>
        </div>
      </app-dialog>
    }

    @if (successReq(); as req) {
      @if ((req.opts.variant ?? 'badge') === 'badge') {
        <app-dialog [open]="true" (openChange)="!$event && confirm.closeSuccess(null)" size="sm" bare panelClass="!rounded-3xl sm:!max-w-[502px]" [ariaLabel]="req.opts.title">
          <div class="flex flex-col items-center px-8 pb-10 pt-[70px] text-center">
            <div class="relative h-[175px] w-full max-w-[438px]" aria-hidden="true">
              <app-icon name="success-star" [size]="175" class="absolute left-1/2 top-0 -translate-x-1/2" />
              <app-icon name="success-check" [size]="55" class="absolute left-1/2 top-[60px] -translate-x-1/2 text-primary-100" />
              <app-icon name="success-star-sm" [size]="27" class="absolute left-[18%] top-[74px]" />
              <app-icon name="success-star-sm" [size]="27" class="absolute right-[18%] top-[74px]" />
              <app-icon name="success-dot" [size]="13" class="absolute left-[13%] top-[81px]" />
              <app-icon name="success-dot" [size]="13" class="absolute right-[13%] top-[81px]" />
              <app-icon name="success-dot" [size]="21" class="absolute right-[6%] top-[77px]" />
              <app-icon name="success-dot" [size]="13" class="absolute left-[5%] top-[114px]" />
              <app-icon name="success-dot" [size]="13" class="absolute left-[14%] top-[160px]" />
              <app-icon name="success-dot" [size]="13" class="absolute left-[37%] top-[174px]" />
              <app-icon name="success-dot" [size]="13" class="absolute left-[53%] top-[174px]" />
            </div>
            <h2 class="mt-4 text-[32px] font-medium leading-[48px] text-primary-700 max-sm:text-[24px] max-sm:leading-9">{{ req.opts.title }}</h2>
            @if (req.opts.message) { <p class="mt-1 text-[14px] leading-6 text-muted-2">{{ req.opts.message }}</p> }
            @if (req.opts.actionText) {
              <button appBtn="auth" size="sm" block class="mt-6 !rounded-[11px]" (click)="confirm.closeSuccess('action')">{{ req.opts.actionText }}</button>
            }
          </div>
        </app-dialog>
      } @else {
        <app-dialog [open]="true" (openChange)="!$event && confirm.closeSuccess(null)" size="sm" bare closeStyle="round"
          panelClass="sm:!max-w-[410px] sm:!rounded-[22px] !bg-[#FDFBF7] !shadow-[0_30px_90px_rgba(11,26,17,0.30)]" [ariaLabel]="req.opts.title">
          <div class="flex flex-col items-center px-9 pb-8 pt-[37px] text-center">
            <span class="grid h-[98px] w-[98px] place-items-center rounded-full border-[0.67px] border-[#D6E8DE]">
              <span class="grid h-[82px] w-[82px] place-items-center rounded-full bg-[#E8F3ED] text-primary-700"><app-icon name="check-lg" [size]="36" /></span>
            </span>
            <h2 class="pt-6 text-[26px] font-bold leading-[39px] text-ink-deep">{{ req.opts.title }}</h2>
            @if (req.opts.message) { <p class="pt-[11px] text-[14px] leading-6 text-[#73756F]">{{ req.opts.message }}</p> }
            @if (req.opts.actionText) {
              <button appBtn="auth" size="sm" block class="mt-[25px] !min-h-[49px] !rounded-[11px] !text-[16px]" (click)="confirm.closeSuccess('action')">{{ req.opts.actionText }}</button>
            }
            @if (req.opts.secondaryText) {
              <button type="button" class="mt-3.5 text-[12px] leading-[18px] text-[#767970] hover:text-primary-700" (click)="confirm.closeSuccess('secondary')">{{ req.opts.secondaryText }}</button>
            }
          </div>
        </app-dialog>
      }
    }
  `,
})
export class ConfirmHostComponent {
  confirm = inject(ConfirmService);
  text = '';

  confirmReq = computed(() => {
    const r = this.confirm.current();
    return r?.kind === 'confirm' ? r : null;
  });
  successReq = computed(() => {
    const r = this.confirm.current();
    return r?.kind === 'success' ? r : null;
  });

  iconFor(o: ConfirmOptions): ConfirmIcon {
    return o.icon ?? (o.danger ? 'alert' : 'check');
  }

  cancel(): void {
    this.text = '';
    this.confirm.close(null);
  }

  accept(): void {
    const v = this.text.trim();
    this.text = '';
    this.confirm.close(v);
  }
}
