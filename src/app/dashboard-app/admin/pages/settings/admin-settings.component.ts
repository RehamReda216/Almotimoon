import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminService, LoaderComponent, MetadataService, NotifyService, PageHeaderComponent } from '../../../../libs';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [ReactiveFormsModule, LoaderComponent, PageHeaderComponent],
  template: `
    <app-page-header title="إعدادات الصفحة الرئيسية" subtitle="الأرقام المعروضة في قسم الإحصائيات" />
    <div class="bg-white rounded-3xl shadow-custom p-6 max-w-3xl">
      <p class="mb-6 rounded-xl bg-secondary-100 text-primary-800 px-4 py-3 text-sm">
        <i class="fas fa-circle-info ms-1"></i> هذه الأرقام تظهر في الصفحة الرئيسية وتزيد تلقائياً مع النشاط
      </p>
      @if (loading()) {
        <app-loader />
      } @else {
        <form [formGroup]="form" (ngSubmit)="save()" class="grid grid-cols-1 sm:grid-cols-2 gap-5">
          @for (f of fields; track f.key) {
            <label class="flex flex-col gap-2">
              <span class="text-primary-700 font-medium">{{ f.label }}</span>
              <input type="number" min="0" step="1" [formControlName]="f.key"
                class="rounded-xl border border-secondary-300 bg-secondary-50 p-3 focus:border-primary-600 focus:ring-0" />
            </label>
          }
          <div class="sm:col-span-2 flex justify-end">
            <button type="submit" [disabled]="form.invalid || saving()" class="px-8 py-3 rounded-xl bg-primary-800 text-white font-bold disabled:opacity-50">
              {{ saving() ? 'جاري الحفظ...' : 'حفظ' }}
            </button>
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

  loading = signal(true);
  saving = signal(false);

  form = this.fb.nonNullable.group({
    meals_delivered: [0, [Validators.required, Validators.min(0)]],
    volunteers_count: [0, [Validators.required, Validators.min(0)]],
    food_suppliers_count: [0, [Validators.required, Validators.min(0)]],
    meetups_count: [0, [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    this.metadata.get().subscribe({
      next: m => {
        this.form.patchValue({
          meals_delivered: m.meals_delivered, volunteers_count: m.volunteers_count,
          food_suppliers_count: m.food_suppliers_count, meetups_count: m.meetups_count,
        });
        this.loading.set(false);
      },
      error: err => { this.notify.error(err); this.loading.set(false); },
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
