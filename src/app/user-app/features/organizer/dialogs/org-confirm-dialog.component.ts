import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, model, output } from '@angular/core';
import { DialogComponent, IconComponent } from '../../../../libs/ui/design';

export type OrgConfirmVariant = 'danger' | 'publish' | 'user-x';

/**
 * Pixel copies of the organizer confirm dialogs (ConfirmService puts the buttons in the opposite order and
 * uses one typography for all three):
 *   variant="danger"  org-d4  إلغاء التجمع (red "!" badge, 18px question, red confirm)
 *   variant="user-x"  org-d6  تأكيد تعطيل حساب المتطوع (user-x badge, 16px question, red confirm)
 *   variant="publish" org-d8  تأكيد نشر التقييم (olive title, soft close, green check badge, small green confirm with a check)
 * The confirm button is on the start (right) side, as in the frames. The dialog does NOT close itself on confirm:
 * run the action with [busy] set, then set open to false.
 *
 *   <app-org-confirm-dialog [(open)]="cancelOpen" variant="danger" title="إلغاء التجمع"
 *     message="هل أنت متأكدة من إلغاء التجمع؟" description="سيتم تحديث حالة التجمع ولن يتمكن المتطوعون من التسجيل."
 *     confirmText="متابعة الإلغاء" cancelText="تراجع" [busy]="cancelling()" (confirmed)="doCancel()" />
 */
@Component({
  selector: 'app-org-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, IconComponent],
  template: `
    <app-dialog [(open)]="open" look="dialog" size="md" [closeStyle]="variant() === 'publish' ? 'soft' : 'circle'" [ariaLabel]="title()" [dismissible]="!busy()">
      <div dialogHeader class="flex shrink-0 items-center pe-12" [class]="variant() === 'publish' ? 'h-10' : 'h-9'">
        <h2 class="text-[22px] font-medium leading-9 sm:text-[24px]" [class]="variant() === 'publish' ? 'text-[#6D632C]' : 'text-primary-700'">{{ title() }}</h2>
      </div>

      <div class="flex flex-col items-center text-center" [class]="bodyPad()">
        @switch (variant()) {
          @case ('publish') { <app-icon name="check-circle-filled" [size]="56" /> }
          @case ('user-x') { <app-icon name="user-x-badge" [size]="60" /> }
          @default {
            <span class="grid h-[58px] w-[58px] place-items-center rounded-full bg-danger-soft text-[28px] leading-[42px] text-danger" aria-hidden="true">!</span>
          }
        }
        @if (variant() === 'danger') {
          <p class="mt-2.5 text-[18px] leading-[27px] text-primary-700">{{ message() }}</p>
          @if (description()) { <p class="text-[11px] leading-4 text-muted">{{ description() }}</p> }
        } @else {
          <p class="pt-[14px] text-[16px] leading-6" [class]="variant() === 'publish' ? 'pt-[14px] text-[#49421D]' : 'pt-4 text-primary-700'">{{ message() }}</p>
          @if (description()) {
            <p class="max-w-[430px] pt-[7px] text-[10px] text-muted" [class]="variant() === 'publish' ? 'leading-[15px]' : 'leading-[19px]'">{{ description() }}</p>
          }
        }
      </div>

      <div dialogFooter class="flex flex-wrap items-stretch justify-center" [class]="footerCls()">
        @if (variant() === 'publish') {
          <button type="button" class="inline-flex h-[42px] w-[125px] items-center justify-center gap-2 rounded-lg border-[0.67px] border-line bg-primary-600 px-[15px] text-[9px] leading-[14px] text-white transition hover:bg-primary-700 disabled:opacity-60"
            [disabled]="busy()" [attr.aria-busy]="busy()" (click)="confirmed.emit()">
            <span>{{ confirmText() }}</span>
            @if (busy()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> }
            @else { <app-icon name="check-badge-btn" [size]="17" /> }
          </button>
          <button type="button" class="inline-flex h-[42px] w-[125px] items-center justify-center rounded-lg border-[0.67px] border-line text-[16px] leading-6 text-[#49421D] transition hover:bg-white disabled:opacity-60"
            [disabled]="busy()" (click)="open.set(false)" autofocus>{{ cancelText() }}</button>
        } @else {
          <button type="button" class="inline-flex items-center justify-center gap-2 rounded-lg border-[0.67px] border-line bg-danger text-[16px] leading-6 text-white transition hover:brightness-95 disabled:opacity-60"
            [class]="btnSize()" [disabled]="busy()" [attr.aria-busy]="busy()" (click)="confirmed.emit()">
            @if (busy()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> }
            {{ confirmText() }}
          </button>
          <button type="button" class="inline-flex items-center justify-center rounded-lg border-[0.67px] border-primary-300 text-[16px] leading-6 text-ink transition hover:bg-white disabled:opacity-60"
            [class]="btnSize()" [disabled]="busy()" (click)="open.set(false)" autofocus>{{ cancelText() }}</button>
        }
      </div>
    </app-dialog>
  `,
})
export class OrgConfirmDialogComponent {
  open = model(false);
  variant = input<OrgConfirmVariant>('danger');
  title = input('تأكيد');
  message = input('');
  description = input('');
  confirmText = input('تأكيد');
  cancelText = input('تراجع');
  busy = input(false, { transform: booleanAttribute });
  confirmed = output<void>();

  bodyPad = computed(() => ({ danger: 'pt-8 pb-2.5', 'user-x': 'pt-[26px] px-2 pb-0.5', publish: 'pt-[22px]' })[this.variant()]);
  footerCls = computed(() => ({ danger: 'gap-2.5 pt-[25px]', 'user-x': 'gap-2 pt-[22px]', publish: 'gap-2 pt-[22px]' })[this.variant()]);
  btnSize = computed(() => (this.variant() === 'danger' ? 'h-[47px] px-[22px]' : 'h-[45px] px-4'));
}
