import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminService, MetadataService, NotifyService } from '../../../../libs';
import { ButtonComponent } from '../../../../libs/ui/design/buttons/button.component';
import { TextFieldComponent } from '../../../../libs/ui/design/forms/text-field.component';
import { IconComponent } from '../../../../libs/ui/design/icons/icon.component';
import { DASH_CARD, DashPageHeadComponent } from '../../../shared/dash-ui.components';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [ReactiveFormsModule, ButtonComponent, TextFieldComponent, IconComponent, DashPageHeadComponent],
  template: `
    <dash-page-head title="إعدادات الصفحة الرئيسية" subtitle="الأرقام المعروضة في قسم الإحصائيات" />
    <div [class]="card + ' mt-5 max-w-3xl p-6 md:p-8'">
      <p class="mb-6 flex items-center gap-2 rounded-[14px] bg-primary-50 px-4 py-3 text-[13px] text-primary-700">
        <app-icon name="information-circle" [size]="18" /> هذه الأرقام تظهر في الصفحة الرئيسية وتزيد تلقائياً مع النشاط
      </p>
      @if (loading()) {
        <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">@for (i of [1, 2, 3, 4]; track i) { <div class="h-[74px] animate-pulse rounded-[14px] bg-[#F7F4EA]"></div> }</div>
      } @else if (error()) {
        <p class="rounded-[14px] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#A44A45]">تعذّر تحميل الأرقام.
          <button type="button" class="font-bold underline" (click)="ngOnInit()">إعادة المحاولة</button></p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="save()" class="grid grid-cols-1 gap-5 sm:grid-cols-2">
          @for (f of fields; track f.key) {
            <app-text-field type="number" [formControlName]="f.key" [label]="f.label" />
          }
          <div class="flex justify-end sm:col-span-2">
            <button appBtn size="md" shape="pill" type="submit" [disabled]="form.invalid" [loading]="saving()" class="!px-8 !bg-ink-dash !text-[14px]">حفظ</button>
          </div>
        </form>
      }
    </div>
  `,
})
export class AdminSettingsComponent implements OnInit {
  private fb = inject(FormBuilder);
  private admin = inject(AdminService);
  private metadata = inject(MetadataService);
  private notify = inject(NotifyService);

  readonly fields = [
    { key: 'meals_delivered', label: 'عدد الوجبات الموزعة' },
    { key: 'volunteers_count', label: 'عدد المتطوعين' },
    { key: 'food_suppliers_count', label: 'عدد المطابخ الشريكة' },
    { key: 'meetups_count', label: 'عدد التجمعات' },
  ] as const;

  readonly card = DASH_CARD;
  loading = signal(true);
  error = signal(false);
  saving = signal(false);

  form = this.fb.nonNullable.group({
    meals_delivered: [0, [Validators.required, Validators.min(0)]],
    volunteers_count: [0, [Validators.required, Validators.min(0)]],
    food_suppliers_count: [0, [Validators.required, Validators.min(0)]],
    meetups_count: [0, [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    this.loading.set(true);
    this.error.set(false);
    this.metadata.get().subscribe({
      next: m => {
        this.form.patchValue({
          meals_delivered: m.meals_delivered, volunteers_count: m.volunteers_count,
          food_suppliers_count: m.food_suppliers_count, meetups_count: m.meetups_count,
        });
        this.loading.set(false);
      },
      error: err => { this.notify.error(err); this.error.set(true); this.loading.set(false); },
    });
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    const values = {
      meals_delivered: Math.floor(Number(v.meals_delivered)),
      volunteers_count: Math.floor(Number(v.volunteers_count)),
      food_suppliers_count: Math.floor(Number(v.food_suppliers_count)),
      meetups_count: Math.floor(Number(v.meetups_count)),
    };
    this.admin.updateMetadata(values).subscribe({
      next: () => { this.notify.success('تم حفظ الأرقام'); this.saving.set(false); },
      error: err => { this.notify.error(err); this.saving.set(false); },
    });
  }
}
