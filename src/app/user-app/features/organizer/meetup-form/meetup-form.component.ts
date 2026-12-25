import { Component, OnInit, inject, input, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Meetup } from '../../../../libs/models/api.models';
import { MeetupPayload, MeetupsService } from '../../../../libs/services/api/content.services';
import { NotifyService } from '../../../../libs/ui/notify.service';
import { LoaderComponent } from '../../../../libs/ui/ui.components';
import { FORMAT_PIPES, toLocalInput } from '../../../../libs/utils/format';

function futureDate(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;
  return new Date(control.value) > new Date() ? null : { past: true };
}

@Component({
  selector: 'app-meetup-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LoaderComponent, ...FORMAT_PIPES],
  templateUrl: './meetup-form.component.html',
})
export class MeetupFormComponent implements OnInit {
  /** present on /organizer/meetups/:id/edit */
  id = input<string>();

  private fb = inject(FormBuilder);
  private meetups = inject(MeetupsService);
  private notify = inject(NotifyService);
  private router = inject(Router);

  loading = signal(false);
  saving = signal(false);
  locating = signal(false);
  existing = signal<Meetup | null>(null);
  files = signal<File[]>([]);
  previews = signal<string[]>([]);

  form = this.fb.nonNullable.group({
    title_ar: ['', [Validators.required, Validators.maxLength(300)]],
    title_en: ['', [Validators.maxLength(300)]],
    description_ar: ['', [Validators.maxLength(5000)]],
    description_en: ['', [Validators.maxLength(5000)]],
    date: ['', [Validators.required]],
    location_ar: ['', [Validators.maxLength(500)]],
    city_ar: ['', [Validators.maxLength(100)]],
    country_ar: ['مصر', [Validators.maxLength(100)]],
    latitude: [null as number | null, [Validators.min(-90), Validators.max(90)]],
    longitude: [null as number | null, [Validators.min(-180), Validators.max(180)]],
    number_of_needed_attendees: [null as number | null, [Validators.min(1)]],
    number_of_needed_funds: [null as number | null, [Validators.min(0)]],
  });

  get isEdit(): boolean {
    return !!this.id();
  }

  ngOnInit(): void {
    const id = this.id();
    if (!id) {
      this.form.controls.date.addValidators(futureDate);
      return;
    }
    this.loading.set(true);
    this.meetups
      .get(id)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: m => {
          this.existing.set(m);
          this.form.patchValue({
            title_ar: m.title_ar ?? '',
            title_en: m.title_en ?? '',
            description_ar: m.description_ar ?? '',
            description_en: m.description_en ?? '',
            date: toLocalInput(m.date),
            location_ar: m.location_ar ?? '',
            city_ar: m.city_ar ?? '',
            country_ar: m.country_ar ?? 'مصر',
            latitude: m.latitude ?? null,
            longitude: m.longitude ?? null,
            number_of_needed_attendees: m.number_of_needed_attendees ?? null,
            number_of_needed_funds: m.number_of_needed_funds ?? null,
          });
        },
        error: err => {
          this.notify.error(err);
          this.router.navigate(['/profile'], { queryParams: { tab: 'organizer' } });
        },
      });
  }

  onFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    const picked = Array.from(input.files ?? []).filter(f => f.type.startsWith('image/'));
    if (picked.length !== (input.files?.length ?? 0)) this.notify.error('يُسمح بالصور فقط');
    const all = [...this.files(), ...picked].slice(0, 10);
    this.files.set(all);
    this.renderPreviews(all);
    input.value = '';
  }

  removeFile(index: number): void {
    const all = this.files().filter((_, i) => i !== index);
    this.files.set(all);
    this.renderPreviews(all);
  }

  private renderPreviews(files: File[]): void {
    this.previews().forEach(url => URL.revokeObjectURL(url));
    this.previews.set(files.map(f => URL.createObjectURL(f)));
  }

  useMyLocation(): void {
    if (!navigator.geolocation) {
      this.notify.error('المتصفح لا يدعم تحديد الموقع');
      return;
    }
    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        this.form.patchValue({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        });
        this.locating.set(false);
      },
      () => {
        this.locating.set(false);
        this.notify.error('تعذر تحديد الموقع');
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notify.error('يرجى مراجعة الحقول المطلوبة');
      return;
    }
    const v = this.form.getRawValue();
    const payload: MeetupPayload = {
      title_ar: v.title_ar.trim(),
      title_en: v.title_en.trim() || v.title_ar.trim(),
      date: new Date(v.date).toISOString(),
    };
    const optionalText = { description_ar: v.description_ar, description_en: v.description_en, location_ar: v.location_ar, city_ar: v.city_ar, country_ar: v.country_ar };
    for (const [key, value] of Object.entries(optionalText)) {
      if (value.trim()) (payload as unknown as Record<string, unknown>)[key] = value.trim();
    }
    const optionalNumbers = { latitude: v.latitude, longitude: v.longitude, number_of_needed_attendees: v.number_of_needed_attendees, number_of_needed_funds: v.number_of_needed_funds };
    for (const [key, value] of Object.entries(optionalNumbers)) {
      if (value !== null && value !== undefined && `${value}` !== '') (payload as unknown as Record<string, unknown>)[key] = Number(value);
    }

    this.saving.set(true);
    const id = this.id();
    const request$ = id ? this.meetups.update(id, payload, this.files()) : this.meetups.create(payload, this.files());
    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.notify.success(id ? 'تم تحديث التجمع' : 'تم إنشاء التجمع بنجاح');
        this.router.navigate(['/profile'], { queryParams: { tab: 'organizer' } });
      },
      error: err => this.notify.error(err),
    });
  }
}
