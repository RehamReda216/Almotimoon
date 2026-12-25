import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  ArTextPipe, ConfirmService, FirstImagePipe, KitchenPortalService, Meal,
  MealPayload, MinutesPipe, NotifyService, PricePipe, ar,
  AttachmentChanges, AttachmentsEditorComponent,
} from '../../../../libs';
import { ButtonComponent } from '../../../../libs/ui/design/buttons/button.component';
import { DialogComponent } from '../../../../libs/ui/design/dialog/dialog.component';
import { DsEmptyStateComponent } from '../../../../libs/ui/design/display/display.components';
import { CheckboxComponent } from '../../../../libs/ui/design/forms/choice-controls.component';
import { TextFieldComponent, TextareaFieldComponent } from '../../../../libs/ui/design/forms/text-field.component';
import { IconComponent } from '../../../../libs/ui/design/icons/icon.component';
import { DASH_CARD, DashBadgeComponent, DashErrorComponent, DashPageHeadComponent, DashSkeletonComponent } from '../../../shared/dash-ui.components';

@Component({
  selector: 'app-kitchen-meals',
  standalone: true,
  imports: [ReactiveFormsModule, AttachmentsEditorComponent, PricePipe, MinutesPipe, FirstImagePipe, ArTextPipe, ButtonComponent, DialogComponent,
    DsEmptyStateComponent, CheckboxComponent, TextFieldComponent, TextareaFieldComponent, IconComponent, DashBadgeComponent, DashErrorComponent,
    DashPageHeadComponent, DashSkeletonComponent],
  templateUrl: './kitchen-meals.component.html',
})
export class KitchenMealsComponent implements OnInit, OnDestroy {
  private portal = inject(KitchenPortalService);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);
  private fb = inject(FormBuilder);

  readonly card = DASH_CARD;
  meals = signal<Meal[]>([]);
  error = signal(false);
  loading = signal(true);
  busyId = signal<string | null>(null);

  formOpen = signal(false);
  editing = signal<Meal | null>(null);
  saving = signal(false);
  media: AttachmentChanges = { keepIds: [], files: [], dirty: false };

  form = this.fb.group({
    name_ar: ['', [Validators.required, Validators.maxLength(200)]],
    name_en: ['', [Validators.maxLength(200)]],
    description_ar: ['', [Validators.maxLength(3000)]],
    description_en: ['', [Validators.maxLength(3000)]],
    price: [0 as number | null, [Validators.required, Validators.min(0)]],
    prepartion_time: [null as number | null, [Validators.min(0), Validators.max(10080)]],
    min_number_of_servings: [null as number | null, [Validators.min(1)]],
    max_number_of_servings: [null as number | null, [Validators.min(1)]],
    categories: [''],
    stock_quantity: [null as number | null, [Validators.min(0)]],
    is_available: [true],
  });

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.resetFiles();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.portal.myMeals().subscribe({
      next: res => { this.meals.set(res.items); this.loading.set(false); },
      error: err => { this.notify.error(err); this.error.set(true); this.loading.set(false); },
    });
  }

  openCreate(): void {
    this.editing.set(null);
    this.form.reset({ name_ar: '', name_en: '', description_ar: '', description_en: '', price: 0, prepartion_time: null,
      min_number_of_servings: null, max_number_of_servings: null, categories: '', stock_quantity: null, is_available: true });
    this.resetFiles();
    this.formOpen.set(true);
  }

  openEdit(m: Meal): void {
    this.editing.set(m);
    this.form.reset({
      name_ar: m.name_ar ?? '', name_en: m.name_en ?? '',
      description_ar: m.description_ar ?? '', description_en: m.description_en ?? '',
      price: m.price ?? 0, prepartion_time: m.prepartion_time ?? null,
      min_number_of_servings: m.min_number_of_servings ?? null, max_number_of_servings: m.max_number_of_servings ?? null,
      categories: (m.categories ?? []).join('، '),
      stock_quantity: m.stock_quantity ?? null, is_available: m.is_available !== false,
    });
    this.resetFiles();
    this.formOpen.set(true);
  }

  onDialogOpen(open: boolean): void {
    if (!open) this.closeForm();
  }

  closeForm(): void {
    this.formOpen.set(false);
    this.resetFiles();
  }

  private resetFiles(): void {
    this.media = { keepIds: [], files: [], dirty: false };
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const num = (x: number | null | undefined) => (x === null || x === undefined || (x as unknown) === '' ? undefined : Number(x));
    const min = num(v.min_number_of_servings);
    const max = num(v.max_number_of_servings);
    if (min && max && min > max) {
      this.notify.error('الحد الأدنى للأفراد أكبر من الحد الأقصى');
      return;
    }
    const payload: MealPayload = {
      name_ar: (v.name_ar ?? '').trim(),
      name_en: (v.name_en ?? '').trim(),
      description_ar: (v.description_ar ?? '').trim(),
      description_en: (v.description_en ?? '').trim(),
      price: Number(v.price ?? 0),
      prepartion_time: num(v.prepartion_time),
      min_number_of_servings: min,
      max_number_of_servings: max,
      categories: (v.categories ?? '').split(/[,،]/).map(s => s.trim()).filter(Boolean),
      is_available: !!v.is_available,
    };
    const stock = num(v.stock_quantity);
    // empty = unlimited; null clears an existing limit on edit
    if (stock !== undefined) payload.stock_quantity = stock;
    else if (this.editing()) payload.stock_quantity = null;

    this.saving.set(true);
    const editing = this.editing();
    if (editing && this.media.dirty) payload.keep_attachments = this.media.keepIds;
    const req = editing ? this.portal.updateMeal(editing._id, payload, this.media.files) : this.portal.createMeal(payload, this.media.files);
    req.subscribe({
      next: meal => {
        this.saving.set(false);
        this.notify.success(editing ? 'تم تحديث الوجبة' : 'تمت إضافة الوجبة');
        if (editing) this.meals.update(list => list.map(m => (m._id === meal._id ? meal : m)));
        else this.meals.update(list => [meal, ...list]);
        this.closeForm();
      },
      error: err => { this.saving.set(false); this.notify.error(err); },
    });
  }

  toggleAvailability(m: Meal): void {
    this.busyId.set(m._id);
    this.portal.setMealAvailability(m._id, m.is_available === false).subscribe({
      next: meal => {
        this.meals.update(list => list.map(x => (x._id === meal._id ? meal : x)));
        this.busyId.set(null);
      },
      error: err => { this.notify.error(err); this.busyId.set(null); },
    });
  }

  async remove(m: Meal): Promise<void> {
    const ok = await this.confirm.ask({ message: `حذف وجبة "${ar(m.name_ar, m.name_en)}"؟`, confirmText: 'حذف', danger: true });
    if (!ok) return;
    this.portal.deleteMeal(m._id).subscribe({
      next: () => { this.meals.update(list => list.filter(x => x._id !== m._id)); this.notify.success('تم حذف الوجبة'); },
      error: err => this.notify.error(err),
    });
  }

  invalid(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.invalid && c.touched;
  }
}
