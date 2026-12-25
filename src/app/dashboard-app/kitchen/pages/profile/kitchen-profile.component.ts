import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Kitchen, KitchenPortalService, KitchenProfileUpdate, MediaPipe, NotifyService, SessionService } from '../../../../libs';
import { ButtonComponent } from '../../../../libs/ui/design/buttons/button.component';
import { PasswordFieldComponent, TextFieldComponent, TextareaFieldComponent } from '../../../../libs/ui/design/forms/text-field.component';
import { IconComponent } from '../../../../libs/ui/design/icons/icon.component';
import { DASH_CARD, DashPageHeadComponent } from '../../../shared/dash-ui.components';

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const PHONE_PATTERN = /^\+?[\d\s-]{7,20}$/;

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const p = group.get('password')?.value;
  const c = group.get('confirm')?.value;
  return p && p !== c ? { mismatch: true } : null;
}

@Component({
  selector: 'app-kitchen-profile',
  standalone: true,
  imports: [ReactiveFormsModule, MediaPipe, ButtonComponent, TextFieldComponent, TextareaFieldComponent, PasswordFieldComponent, IconComponent, DashPageHeadComponent],
  templateUrl: './kitchen-profile.component.html',
})
export class KitchenProfileComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private portal = inject(KitchenPortalService);
  private notify = inject(NotifyService);
  session = inject(SessionService);

  readonly card = DASH_CARD;
  saving = signal(false);
  locating = signal(false);
  logoFile: File | null = null;
  coverFile: File | null = null;
  logoPreview = signal<string | null>(null);
  coverPreview = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    name_ar: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    name_en: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    description_ar: ['', Validators.maxLength(2000)],
    description_en: ['', Validators.maxLength(2000)],
    phone_number: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    manager_name: ['', Validators.maxLength(100)],
    address: [''],
    city: [''],
    country: [''],
    latitude: [null as number | null, [Validators.min(-90), Validators.max(90)]],
    longitude: [null as number | null, [Validators.min(-180), Validators.max(180)]],
  });

  passwordForm = this.fb.nonNullable.group(
    { password: ['', [Validators.pattern(PASSWORD_PATTERN)]], confirm: [''] },
    { validators: passwordsMatch },
  );

  ngOnInit(): void {
    const k = this.session.kitchen();
    if (k) this.fill(k);
    this.portal.loadProfile().subscribe({ next: kitchen => this.fill(kitchen), error: () => undefined });
  }

  ngOnDestroy(): void {
    [this.logoPreview(), this.coverPreview()].forEach(u => u && URL.revokeObjectURL(u));
  }

  private fill(k: Kitchen): void {
    if (this.form.dirty) return;
    this.form.reset({
      name_ar: k.name_ar ?? '', name_en: k.name_en ?? '',
      description_ar: k.description_ar ?? '', description_en: k.description_en ?? '',
      phone_number: k.phone_number ?? '', manager_name: k.manager_name ?? '',
      address: k.location?.address ?? '', city: k.location?.city ?? '', country: k.location?.country ?? '',
      latitude: k.location?.latitude ?? null, longitude: k.location?.longitude ?? null,
    });
  }

  onFile(kind: 'logo' | 'cover', input: HTMLInputElement): void {
    const file = input.files?.[0] ?? null;
    const preview = kind === 'logo' ? this.logoPreview : this.coverPreview;
    const old = preview();
    if (old) URL.revokeObjectURL(old);
    preview.set(file ? URL.createObjectURL(file) : null);
    if (kind === 'logo') this.logoFile = file;
    else this.coverFile = file;
  }

  useMyLocation(): void {
    if (!navigator.geolocation) {
      this.notify.error('المتصفح لا يدعم تحديد الموقع');
      return;
    }
    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        this.form.patchValue({ latitude: +pos.coords.latitude.toFixed(6), longitude: +pos.coords.longitude.toFixed(6) });
        this.form.markAsDirty();
        this.locating.set(false);
      },
      () => { this.notify.error('تعذر تحديد الموقع، تأكد من السماح بالوصول للموقع'); this.locating.set(false); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  save(): void {
    if (this.form.invalid || this.passwordForm.invalid) {
      this.form.markAllAsTouched();
      this.passwordForm.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const lat = v.latitude === null || (v.latitude as unknown) === '' ? null : Number(v.latitude);
    const lng = v.longitude === null || (v.longitude as unknown) === '' ? null : Number(v.longitude);
    const fields: KitchenProfileUpdate = {
      name_ar: v.name_ar.trim(), name_en: v.name_en.trim(),
      description_ar: v.description_ar.trim(), description_en: v.description_en.trim(),
      phone_number: v.phone_number.trim(), manager_name: v.manager_name.trim(),
      location: { address: v.address.trim(), city: v.city.trim(), country: v.country.trim(), latitude: lat, longitude: lng },
    };
    const password = this.passwordForm.getRawValue().password;
    if (password) fields.password = password;

    this.saving.set(true);
    this.portal.updateProfile(fields, { profilePicture: this.logoFile, coverImage: this.coverFile }).subscribe({
      next: k => {
        this.saving.set(false);
        this.logoFile = null;
        this.coverFile = null;
        this.form.markAsPristine();
        this.passwordForm.reset({ password: '', confirm: '' });
        this.fill(k);
        this.notify.success('تم حفظ بيانات المطبخ');
      },
      error: err => { this.saving.set(false); this.notify.error(err); },
    });
  }

  invalid(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.invalid && c.touched;
  }
}
