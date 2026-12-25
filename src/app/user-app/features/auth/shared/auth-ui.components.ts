import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { ButtonComponent, DialogComponent, IconComponent } from '../../../../libs/ui/design';
import { AUTH_IMG } from './auth-utils';

/**
 * Heading block of the flow screens (login-1/2/5/6, signup-4, auth-t*, auth-m*):
 * optional 62px badge, green eyebrow, 38/29/27px title, grey paragraph.
 * `align`: start, center, or `center-lg` (centred on desktop, start below — login-1 vs auth-t2).
 */
@Component({
  selector: 'app-auth-heading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  host: { class: 'block' },
  template: `
    <div class="flex flex-col" [class]="wrap()">
      @if (badge()) {
        <span class="block pb-[17px]" [class]="align() === 'center-lg' ? 'self-center' : ''" aria-hidden="true">
          @if (badge() === 'mail') { <app-icon name="mail-badge" [size]="62" /> } @else { <img [src]="lockBadge" alt="" class="h-[62px] w-[62px]" /> }
        </span>
      }
      <header class="flex flex-col pb-[27px]" [class]="wrap()">
        @if (eyebrow()) { <p class="text-[13px] font-medium leading-5 text-primary-600">{{ eyebrow() }}</p> }
        <h1 class="pt-[7px] text-[27px] font-bold leading-[34px] tracking-[-0.68px] text-ink-deep sm:text-[29px] sm:leading-9 sm:tracking-[-0.73px] lg:text-[38px] lg:leading-[48px] lg:tracking-[-0.95px]">{{ title() }}</h1>
        @if (text()) { <p class="pt-2.5 text-[13px] leading-[23px] text-muted-2 sm:text-[14px] sm:leading-6">{{ text() }}</p> }
        <ng-content />
      </header>
    </div>
  `,
})
export class AuthHeadingComponent {
  eyebrow = input('');
  title = input.required<string>();
  text = input('');
  badge = input<'mail' | 'lock' | null>(null);
  align = input<'start' | 'center' | 'center-lg'>('start');
  readonly lockBadge = AUTH_IMG.lockBadge;

  wrap(): string {
    switch (this.align()) {
      case 'center':
        return 'items-center text-center';
      case 'center-lg':
        return 'items-start text-start lg:items-center lg:text-center';
      default:
        return 'items-start text-start';
    }
  }
}

/** "رجوع" link above the flow screens (arrow on the right in RTL). */
@Component({
  selector: 'app-auth-back',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  host: { class: 'flex justify-start pb-5' },
  template: `
    <button type="button" class="inline-flex items-center gap-[5px] text-[12px] leading-[18px] text-muted-3 hover:text-primary-700" (click)="back.emit()">
      <app-icon name="arrow-right" [size]="18" />رجوع
    </button>
  `,
})
export class AuthBackComponent {
  back = output<void>();
}

/**
 * Result dialogs of the auth flows (410 wide, ring icon, title, text, main button, small link):
 *  success — signup-sec3 / login-section · error — signup-sec1 · offline — signup-sec2.
 */
@Component({
  selector: 'app-auth-status-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, ButtonComponent, IconComponent],
  template: `
    <app-dialog [(open)]="open" size="sm" bare closeStyle="round" [ariaLabel]="title()"
      panelClass="sm:!max-w-[410px] sm:!rounded-[22px] !bg-[#FDFBF7] border-[0.67px] border-white/60 !shadow-[0_30px_90px_rgba(11,26,17,0.30)]">
      <div class="flex flex-col items-center px-9 pb-8 pt-[37px] text-center">
        <span class="grid h-[98px] w-[98px] place-items-center rounded-full border-[0.67px]"
          [class]="kind() === 'error' ? 'border-[#F1D7D2]' : kind() === 'offline' ? 'border-[#E3E2DC]' : 'border-[#D6E8DE]'" aria-hidden="true">
          <span class="grid h-[82px] w-[82px] place-items-center rounded-full"
            [class]="kind() === 'error' ? 'bg-[#FAECE9]' : kind() === 'offline' ? 'bg-[#F0EFEB]' : 'bg-[#E8F3ED] text-primary-700'">
            @switch (kind()) {
              @case ('error') { <img [src]="img.warning" alt="" class="h-9 w-9" /> }
              @case ('offline') { <img [src]="img.noWifi" alt="" class="h-9 w-9" /> }
              @default { <app-icon name="check-lg" [size]="36" /> }
            }
          </span>
        </span>
        <h2 class="pt-6 text-[26px] font-bold leading-[39px] text-ink-deep">{{ title() }}</h2>
        @if (message()) { <p class="pt-[11px] text-[14px] leading-6 text-[#73756F]">{{ message() }}</p> }
        <button appBtn="auth" size="sm" block class="mt-[25px] !min-h-[49px] !rounded-[11px] !text-[16px]" (click)="action.emit()">{{ actionText() }}</button>
        @if (secondaryText()) {
          <button type="button" class="mt-3.5 text-[12px] leading-[18px] text-[#767970] hover:text-primary-700" (click)="secondary.emit()">{{ secondaryText() }}</button>
        }
      </div>
    </app-dialog>
  `,
})
export class AuthStatusDialogComponent {
  open = model(false);
  kind = input<'success' | 'error' | 'offline'>('success');
  title = input('');
  message = input('');
  actionText = input('');
  secondaryText = input('العودة للصفحة الرئيسية');
  action = output<void>();
  secondary = output<void>();
  readonly img = AUTH_IMG;
}

/** Terms of use / privacy modal (signup-dialog, signup-dialog-m on mobile). */
@Component({
  selector: 'app-terms-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, ButtonComponent, IconComponent],
  template: `
    <app-dialog [(open)]="open" size="md" bare closeStyle="round" [closable]="false" ariaLabel="شروط الاستخدام وسياسة الخصوصية"
      panelClass="sm:!max-w-[620px] sm:!rounded-[22px] !bg-[#FDFBF7] border-[0.67px] border-white/60 !shadow-[0_30px_90px_rgba(11,26,17,0.30)]">
      <div class="flex max-h-[92vh] flex-col">
        <header class="flex shrink-0 items-start justify-between gap-4 px-5 pb-5 pt-[25px] sm:px-7">
          <div class="flex flex-col">
            <p class="text-[13px] font-medium leading-5 text-primary-600">المطعمون</p>
            <h2 class="pt-[3px] text-[22px] font-bold leading-[33px] text-ink-deep">شروط الاستخدام وسياسة الخصوصية</h2>
          </div>
          <button type="button" class="shrink-0 rounded-full text-primary-700 transition hover:bg-primary-50 focus-visible:ring-[3px] focus-visible:ring-primary-200"
            aria-label="إغلاق" (click)="open.set(false)">
            <app-icon name="close-round" [size]="35" />
          </button>
        </header>
        <div class="scrollbar-thin min-h-0 flex-1 overflow-y-auto border-t-[0.67px] border-[#E7E5DD] px-5 pb-2.5 pt-[22px] sm:max-h-[280px] sm:px-7" tabindex="0">
          <p class="inline-block rounded-full bg-primary-50 px-2.5 py-1 text-[11px] leading-[21px] text-primary-600">آخر تحديث: ٢٠ مايو ٢٠٢٥</p>
          @for (s of sections; track s.title; let first = $first) {
            <h3 class="text-[15px] font-bold leading-7 text-[#2D5A42]" [class]="first ? 'pt-2.5' : 'pt-[18px]'">{{ s.title }}</h3>
            <p class="pt-1 text-[13px] leading-[25px] text-[#60635D]">{{ s.body }}</p>
          }
        </div>
        <footer class="flex shrink-0 flex-col items-stretch gap-5 border-t-[0.67px] border-[#E7E5DD] px-5 pb-[25px] pt-[18px] sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p class="flex items-center gap-1.5 text-[11px] leading-4 text-[#8A8A84]">
            <app-icon name="shield-lock" [size]="15" />خصوصيتك وأمانك أولوية لدينا
          </p>
          <button appBtn="auth" size="sm" class="!min-h-[49px] !w-[180px] self-end !rounded-[11px] !text-[16px] sm:self-auto" (click)="accept()">
            <span class="sm:hidden">إغلاق والموافقة</span><span class="hidden sm:inline">الموافقة</span>
          </button>
        </footer>
      </div>
    </app-dialog>
  `,
})
export class TermsDialogComponent {
  open = model(false);
  accepted = output<void>();

  readonly sections = [
    {
      title: '١. مقدمة وقبول الشروط',
      body: 'مرحباً بك في منصة المطعمون. باستخدامك للمنصة أو إنشاء حساب متطوع، فإنك توافق على الالتزام بهذه الشروط والمبادئ المجتمعية، وتتعهد بتقديم بيانات صحيحة وحديثة.',
    },
    {
      title: '٢. السلوك المجتمعي',
      body: 'يلتزم المتطوع بالتعامل باحترام ورحمة مع المستفيدين والمنظمين، والمحافظة على كرامة الأفراد وخصوصيتهم، وعدم تصوير أو نشر أي معلومات شخصية دون موافقة صريحة.',
    },
    {
      title: '٣. حماية البيانات',
      body: 'نستخدم المعلومات التي تقدمها لإدارة حسابك، وتنسيق فرص التطوع، وتحسين جودة خدماتنا. لا تُباع بياناتك ولا تُشارك لأغراض تجارية، ويتم الاحتفاظ بها وفق إجراءات حماية مناسبة.',
    },
    {
      title: '٤. سلامة الغذاء والتوزيع',
      body: 'يجب اتباع تعليمات السلامة والنظافة المعتمدة في جميع مراحل الاستلام والتعبئة والتوزيع، والإبلاغ فوراً عن أي منتج غير صالح أو ظرف قد يؤثر في سلامة المستفيدين.',
    },
    {
      title: '٥. تحديث الشروط',
      body: 'قد نقوم بتحديث هذه الشروط عند الحاجة، وسنوضح تاريخ آخر تحديث. استمرارك في استخدام المنصة بعد نشر التحديث يعني موافقتك على النسخة الجديدة.',
    },
  ] as const;

  accept(): void {
    this.accepted.emit();
    this.open.set(false);
  }
}
