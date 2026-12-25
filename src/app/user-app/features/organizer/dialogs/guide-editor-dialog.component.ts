import { ChangeDetectionStrategy, Component, effect, inject, model, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SettingsService } from '../../../../libs/services/api/community.services';
import { DialogComponent, IconComponent, NotifyService, SkeletonComponent } from '../../../../libs/ui/design';
import { AppError } from '../../../../libs/utils/errors';
import { ORG_PRIMARY_BTN, ORG_TEXTAREA } from './org-dialog.styles';

/** Starter text from org-d1, offered when no guide has been saved yet. */
export const DEFAULT_VOLUNTEER_GUIDE = `مرحباً بك في فريق المطعمون التطوعي.

قبل التجمع:
• تأكد من الوصول إلى نقطة التلاقي قبل الموعد بـ 15 دقيقة.
• ارتدِ الزي المناسب واحضر بطاقة التعريف.

أثناء التجمع:
• اتبع تعليمات قائد الفريق والمهمة المسندة إليك.
• تعامل باحترام وخصوصية مع المستفيدين.

الأسئلة الشائعة:
كيف أعرف مهمتي؟ ستظهر مهمتك في تفاصيل التجمع وسيؤكدها المنظّم.
ماذا أفعل إذا تعذر حضوري؟ أرسل اعتذارك مبكراً مع توضيح السبب.`;

/**
 * org-d1 "دليل المتطوع الميداني": edit the volunteer guide (settings.volunteer_guide).
 *   <app-guide-editor-dialog [(open)]="guideOpen" (saved)="..." />
 */
@Component({
  selector: 'app-guide-editor-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DialogComponent, IconComponent, SkeletonComponent],
  template: `
    <app-dialog [(open)]="open" look="dialog" title="دليل المتطوع الميداني" panelClass="sm:!max-w-[650px]">
      <div class="flex flex-col pt-4">
        <p class="text-[10px] leading-[18px] text-muted">عدّلي التعليمات والأسئلة الشائعة التي تظهر للمتطوعين قبل المشاركة الميدانية.</p>
        <label for="org-guide-text" class="pb-[7px] pt-4 text-[11px] font-medium leading-4 text-primary-700">محتوى دليل المتطوع</label>
        @if (loading()) {
          <app-skeleton class="h-[320px] w-full rounded-lg" />
        } @else {
          <textarea id="org-guide-text" [(ngModel)]="text" maxlength="20000" [placeholder]="placeholder"
            [class]="textarea"></textarea>
        }
        @if (error()) { <p class="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] text-danger-text" role="alert">{{ error() }}</p> }
      </div>
      <div dialogFooter class="pt-[14px]">
        <button type="button" [class]="primaryBtn + ' w-full'" [disabled]="saving() || loading() || !text().trim()" [attr.aria-busy]="saving()" (click)="save()">
          <span>حفظ التعديلات</span>
          @if (saving()) { <span class="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> }
          @else { <app-icon name="check" [size]="20" /> }
        </button>
      </div>
    </app-dialog>
  `,
})
export class GuideEditorDialogComponent {
  private settings = inject(SettingsService);
  private notify = inject(NotifyService);

  open = model(false);
  saved = output<string>();

  protected readonly placeholder = DEFAULT_VOLUNTEER_GUIDE;
  protected readonly primaryBtn = ORG_PRIMARY_BTN;
  protected readonly textarea = ORG_TEXTAREA + ' h-[320px] !text-[11px] !leading-[22px] !text-ink';
  text = signal('');
  loading = signal(false);
  saving = signal(false);
  error = signal('');

  constructor() {
    effect(() => {
      if (this.open()) untracked(() => this.load());
    });
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');
    this.settings.public().subscribe({
      next: s => {
        this.text.set(s?.volunteer_guide?.trim() ? s.volunteer_guide : DEFAULT_VOLUNTEER_GUIDE);
        this.loading.set(false);
      },
      error: (e: AppError) => {
        this.text.set(DEFAULT_VOLUNTEER_GUIDE);
        this.error.set(e?.message || 'تعذر تحميل الدليل الحالي');
        this.loading.set(false);
      },
    });
  }

  save(): void {
    const value = this.text().trim();
    if (!value || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.settings.update({ volunteer_guide: value }).subscribe({
      next: () => {
        this.saving.set(false);
        this.notify.success('تم حفظ دليل المتطوع');
        this.saved.emit(value);
        this.open.set(false);
      },
      error: (e: AppError) => {
        this.saving.set(false);
        this.error.set(e?.message || 'تعذر حفظ الدليل');
      },
    });
  }
}
