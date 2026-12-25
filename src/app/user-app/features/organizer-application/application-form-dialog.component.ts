import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, model, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { ApplicantType, OrganizerApplication } from '../../../libs/models/api.models';
import { OrganizerApplicationsService } from '../../../libs/services/api/community.services';
import { MetadataService } from '../../../libs/services/api/content.services';
import { SessionService } from '../../../libs/services/session.service';
import { DS_FORMS, DialogComponent, IconComponent, SelectOption, egyptianPhone } from '../../../libs/ui/design';
import { AppError } from '../../../libs/utils/errors';
import { APPLICANT_TYPES, APPLICATION_ASSETS } from './application.data';

/**
 * "التقديم كمنظم تجمعات" application modal.
 * Desktop (feedback-modal-1 individual / feedback-modal-2 restaurant): two columns, dark sidebar on the right.
 * Tablet (container-md / appstep-md) and mobile (appstep-sm / container-sm2): the sidebar becomes a header.
 * Emits (submitted) with the created application, or (conflict) on 409 (an open application already exists).
 */
@Component({
  selector: 'app-org-application-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DialogComponent, IconComponent, ...DS_FORMS],
  template: `
    <app-dialog [(open)]="open" bare size="xl" [closable]="false" [dismissible]="!saving()" ariaLabel="التقديم كمنظم تجمعات"
      panelClass="!bg-paper sm:!max-w-[724px] lg:!max-w-[1120px] !rounded-t-[28px] sm:!rounded-[28px] !border-[0.67px] !border-line-soft !shadow-[0_24px_64px_rgba(55,98,77,0.16)]">
      <div class="flex flex-col lg:min-h-[626px] lg:flex-row">
        <!-- Sidebar (right on desktop, header on tablet / mobile) -->
        <aside class="relative flex shrink-0 flex-col overflow-hidden bg-ink p-6 sm:p-[30px] lg:w-[383px] lg:p-12">
          <span class="pointer-events-none absolute -left-[111px] top-[161px] h-64 w-64 rounded-full border-[0.67px] border-page/[.16] lg:left-[-111px] lg:top-[498px]" aria-hidden="true"></span>
          <button type="button" (click)="close()" aria-label="إغلاق"
            class="absolute end-4 top-4 z-10 grid h-8 w-8 place-items-center rounded-full text-page/80 transition hover:bg-page/10 hover:text-page focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-300 lg:hidden">
            <app-icon name="x-mark" [size]="20" [stroke]="2" />
          </button>
          <p class="text-[10.56px] font-bold leading-4 tracking-[0.32px] text-secondary-400 sm:text-[11.84px] sm:leading-[18px] sm:tracking-[0.36px]">انضم إلى شبكة صُنّاع الأثر</p>
          <h2 class="pt-[9px] font-almarai text-[25.6px] font-bold leading-[38px] text-page sm:text-[29.76px] sm:leading-[45px] lg:text-[37.6px] lg:leading-[56px]">التقديم كمنظم تجمعات</h2>
          <p class="pt-4 text-[14.4px] leading-[27px] text-primary-100 lg:max-w-[240px]">شاركنا بياناتك الأساسية، وسيقوم فريقنا بمراجعة الطلب والتواصل معك.</p>
          <div class="relative mt-8 flex items-start gap-[13px] rounded-20 border-[0.67px] border-page/[.16] bg-page/[.08] p-4 lg:mt-auto">
            <img [src]="assets.spark" alt="" class="h-6 w-6 shrink-0" />
            <div>
              <p class="text-[13.12px] font-bold leading-5 text-page">لماذا تصبح منظمًا؟</p>
              <p class="text-[12px] leading-5 text-primary-100">قد مجتمعك، اصنع تجارب هادفة، ووسّع دائرة الأثر.</p>
            </div>
          </div>
        </aside>

        <!-- Form -->
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="relative flex min-w-0 flex-1 flex-col px-4 py-6 sm:p-[30px] lg:p-12">
          <button type="button" (click)="close()" aria-label="إغلاق"
            class="absolute end-4 top-4 hidden h-8 w-8 place-items-center rounded-full text-primary-700 transition hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-200 lg:grid">
            <app-icon name="x-mark" [size]="20" [stroke]="2" />
          </button>

          <app-radio-cards formControlName="applicant_type" label="نوع المنظم" [options]="types" />

          <div class="grid grid-cols-1 gap-x-[18px] gap-y-[17px] pt-6 sm:grid-cols-2">
            <app-text-field formControlName="name" [label]="isRestaurant() ? 'اسم المطعم' : 'الاسم'" autocomplete="name"
              [placeholder]="isRestaurant() ? 'اكتب اسم المطعم أو الجهة' : 'اكتب اسمك بالكامل'" [maxlength]="150" />
            <app-text-field formControlName="phone" label="رقم التليفون" type="tel" inputmode="tel" [dir]="'ltr'" autocomplete="tel"
              placeholder="01xxxxxxxxx" [maxlength]="20" class="sm:row-start-1 sm:col-start-2" />
            <app-select-field formControlName="governorate" label="المحافظة" [options]="governorateOptions()" searchable
              [placeholder]="govError() ? 'تعذر تحميل المحافظات' : 'اختر المحافظة'" />
            <app-textarea-field formControlName="address" label="العنوان" placeholder="اكتب العنوان بالتفصيل" [rows]="4" [maxlength]="300"
              class="sm:col-span-2" />
          </div>

          @if (error()) {
            <p role="alert" class="mt-4 rounded-xl border-[0.67px] border-danger/30 bg-danger-soft px-4 py-3 text-[13px] font-medium text-danger-text">{{ error() }}</p>
          }

          <div class="mt-[27px] flex flex-col gap-4 border-t-[0.67px] border-line-soft pt-5 sm:flex-row sm:items-center sm:justify-between lg:mt-auto">
            <p class="max-w-[240px] text-[11.52px] leading-[18px] text-primary-500">جميع بياناتك محفوظة وتُستخدم لمراجعة الطلب فقط.</p>
            <button type="submit" [disabled]="saving()" [attr.aria-busy]="saving() || null"
              class="flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl bg-primary-700 px-5 py-3 text-[14.08px] font-bold leading-[21px] text-page transition hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-200 disabled:cursor-not-allowed disabled:opacity-60 sm:order-first sm:w-[208px]">
              @if (saving()) {
                <span class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true"></span>
              }
              إرسال طلب الانضمام
              <app-icon name="arrow-left" [size]="18" />
            </button>
          </div>
        </form>
      </div>
    </app-dialog>
  `,
})
export class OrgApplicationFormComponent {
  private fb = inject(FormBuilder);
  private applications = inject(OrganizerApplicationsService);
  private metadata = inject(MetadataService);
  private session = inject(SessionService);
  private destroyRef = inject(DestroyRef);

  open = model(false);
  submitted = output<OrganizerApplication>();
  conflict = output<void>();

  readonly types = APPLICANT_TYPES;
  readonly assets = APPLICATION_ASSETS;
  saving = signal(false);
  error = signal('');
  govError = signal(false);

  form = this.fb.nonNullable.group({
    applicant_type: ['individual' as ApplicantType],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    phone: ['', [Validators.required, egyptianPhone()]],
    governorate: ['', Validators.required],
    address: ['', [Validators.required, Validators.maxLength(300)]],
  });

  private type = toSignal(this.form.controls.applicant_type.valueChanges, { initialValue: 'individual' as ApplicantType });
  isRestaurant = computed(() => this.type() === 'restaurant');

  governorates = toSignal(
    this.metadata.governorates().pipe(
      catchError(() => {
        this.govError.set(true);
        return of([]);
      }),
    ),
    { initialValue: [] },
  );
  governorateOptions = computed<SelectOption[]>(() => this.governorates().map(g => ({ value: g.ar, label: g.ar })));

  constructor() {
    // prefill from the profile each time the modal opens with a pristine form
    effect(() => {
      if (!this.open()) return;
      untracked(() => {
        this.error.set('');
        if (this.form.pristine) this.prefill();
      });
    });
    // switching فرد / مطعم: the personal name doesn't fit as a restaurant name
    this.form.controls.applicant_type.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(t => {
      const own = this.session.user()?.name ?? '';
      const name = this.form.controls.name;
      if (t === 'restaurant' && own && name.value === own) name.setValue('');
      if (t === 'individual' && !name.value && own) name.setValue(own);
      name.markAsUntouched();
    });
  }

  private prefill(): void {
    const u = this.session.user();
    if (!u) return;
    this.form.patchValue(
      {
        name: this.form.value.applicant_type === 'restaurant' ? '' : u.name ?? '',
        phone: u.phone_number ?? '',
        governorate: u.governorate ?? '',
        address: u.address ?? '',
      },
      { emitEvent: false },
    );
  }

  close(): void {
    if (!this.saving()) this.open.set(false);
  }

  submit(): void {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.applications
      .submit({ ...v, name: v.name.trim(), phone: v.phone.replace(/[\s-]/g, ''), address: v.address.trim() })
      .subscribe({
        next: app => {
          this.saving.set(false);
          this.form.reset();
          this.open.set(false);
          this.submitted.emit(app);
        },
        error: (e: AppError) => {
          this.saving.set(false);
          if (e.status === 409) {
            this.open.set(false);
            this.conflict.emit();
            return;
          }
          this.error.set(e.status === 403 ? 'لا يمكن لهذا الحساب التقديم كمنظم تجمعات.' : e.message || 'تعذر إرسال الطلب، حاول مرة أخرى.');
        },
      });
  }
}
