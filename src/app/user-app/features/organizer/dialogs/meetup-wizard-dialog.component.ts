import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { Meetup } from '../../../../libs/models/api.models';
import { MeetupPayload, MeetupsService } from '../../../../libs/services/api/content.services';
import { SessionService } from '../../../../libs/services/session.service';
import { DialogComponent, IconComponent, MEETUP_FALLBACK_IMAGE, NotifyService } from '../../../../libs/ui/design';
import { AppError } from '../../../../libs/utils/errors';
import { ar, firstImage } from '../../../../libs/utils/format';
import { ORG_ERROR, ORG_INPUT, ORG_INVALID, ORG_LABEL, ORG_PRIMARY_BTN, ORG_SECONDARY_BTN, ORG_TEXTAREA } from './org-dialog.styles';

const URL_RX = /^https?:\/\/\S+$/i;
const MAX_COVER_MB = 8;
const STEP1 = ['title', 'date', 'time', 'meeting_point'] as const;

function optionalUrl(c: AbstractControl): ValidationErrors | null {
  const v = String(c.value ?? '').trim();
  return !v || URL_RX.test(v) ? null : { url: true };
}

const pad = (n: number) => String(n).padStart(2, '0');
const toDateInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toTimeInput = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

let seq = 0;

/**
 * org-d10/d11 (create) and org-d12/d13 (edit): two-step meetup wizard.
 *   <app-meetup-wizard-dialog [(open)]="wizardOpen" [meetup]="editing()" (saved)="reload()" />
 * Step 1: title, description, date, time, meeting point. Step 2: maps link, target meals, beneficiaries,
 * volunteer limit / "open" toggle, cover image (sent as attachments[0]).
 * The frames left-align labels and values (as rendered in Figma); that is kept on purpose.
 */
@Component({
  selector: 'app-meetup-wizard-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DialogComponent, IconComponent],
  template: `
    <app-dialog [(open)]="open" look="dialog" closeStyle="soft" size="md" [ariaLabel]="heading()">
      <div dialogHeader class="flex h-10 shrink-0 items-center pe-12">
        <h2 class="text-[22px] font-medium leading-9 text-[#6D632C] sm:text-[24px]">{{ heading() }}</h2>
      </div>

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="flex flex-col gap-[14px] pt-[22px]">
        <!-- step indicator -->
        <div class="flex h-[55px] items-center gap-3 border-b-[0.67px] border-line pb-[7px]">
          <div class="flex shrink-0 items-center gap-[7px]" [attr.aria-current]="step() === 1 ? 'step' : null">
            <span class="text-[8px] font-bold leading-3 text-success">التفاصيل الأساسية</span>
            <span class="grid h-[27px] w-[27px] place-items-center rounded-full border-[0.67px] border-primary-600 bg-primary-600 text-[9px] font-bold leading-[14px] text-white shadow-[0_0_0_4px_rgba(74,130,102,0.09)]">1</span>
          </div>
          <div class="h-[3px] flex-1 overflow-hidden rounded-full bg-[#E1E3D9]" role="progressbar" aria-label="تقدم الخطوات"
            aria-valuemin="1" aria-valuemax="2" [attr.aria-valuenow]="step()">
            <div class="h-full bg-[#C49D42] transition-all duration-300" [style.width]="step() === 2 ? '100%' : '0%'"></div>
          </div>
          <div class="flex shrink-0 items-center gap-[7px]" [attr.aria-current]="step() === 2 ? 'step' : null">
            <span class="text-[8px] font-bold leading-3" [class]="step() === 2 ? 'text-success' : 'text-muted'">الإحصائيات والصورة</span>
            <span class="grid h-[27px] w-[27px] place-items-center rounded-full border-[0.67px] text-[9px] font-bold leading-[14px]"
              [class]="step() === 2 ? 'border-primary-600 bg-primary-600 text-white shadow-[0_0_0_4px_rgba(74,130,102,0.09)]' : 'border-[#C9D7CD] bg-[#F1F2E9] text-muted'">2</span>
          </div>
        </div>

        @if (step() === 1) {
          <div>
            <label [for]="ids.title" [class]="label">عنوان التجمع</label>
            <input [id]="ids.title" type="text" formControlName="title" maxlength="300" [class]="cls('title')" />
            @if (bad('title')) { <p [class]="err">من فضلك اكتبي عنوان التجمع</p> }
          </div>
          <div>
            <label [for]="ids.description" [class]="label">الوصف</label>
            <textarea [id]="ids.description" formControlName="description" rows="5" maxlength="5000" [class]="textarea"></textarea>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label [for]="ids.date" [class]="label">التاريخ</label>
              <input [id]="ids.date" type="date" formControlName="date" [class]="cls('date')" />
              @if (bad('date')) { <p [class]="err">{{ form.controls.date.hasError('past') ? 'الموعد في الماضي' : 'اختاري التاريخ' }}</p> }
            </div>
            <div>
              <label [for]="ids.time" [class]="label">الوقت</label>
              <input [id]="ids.time" type="time" formControlName="time" [class]="cls('time')" />
              @if (bad('time')) { <p [class]="err">اختاري الوقت</p> }
            </div>
          </div>
          <div>
            <label [for]="ids.point" [class]="label">نقطة التلاقي أو التجمع</label>
            <input [id]="ids.point" type="text" formControlName="meeting_point" maxlength="500" placeholder="مثال: بجوار مسجد الرحمة، شارع الهرم" [class]="cls('meeting_point')" />
            @if (bad('meeting_point')) { <p [class]="err">من فضلك حددي نقطة التلاقي</p> }
          </div>
          <button type="button" [class]="primaryBtn + ' w-full'" (click)="next()">
            <span aria-hidden="true">←</span><span>التالي</span>
          </button>
        } @else {
          <div>
            <label [for]="ids.maps" [class]="label">رابط خرائط جوجل</label>
            <input [id]="ids.maps" type="url" formControlName="google_maps_url" maxlength="1000" placeholder="https://maps.google.com" [class]="cls('google_maps_url')" />
            @if (bad('google_maps_url')) { <p [class]="err">الرابط غير صحيح (يبدأ بـ https://)</p> }
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label [for]="ids.meals" [class]="label">الوجبات المستهدفة</label>
              <input [id]="ids.meals" type="number" inputmode="numeric" min="0" formControlName="target_meals" placeholder="100" [class]="cls('target_meals')" />
              @if (bad('target_meals')) { <p [class]="err">رقم صحيح من 0 فأكثر</p> }
            </div>
            <div>
              <label [for]="ids.benef" [class]="label">عدد المستفيدين</label>
              <input [id]="ids.benef" type="number" inputmode="numeric" min="0" formControlName="beneficiaries_count" placeholder="150" [class]="cls('beneficiaries_count')" />
              @if (bad('beneficiaries_count')) { <p [class]="err">رقم صحيح من 0 فأكثر</p> }
            </div>
          </div>

          <div class="flex flex-col gap-3 rounded-10 border-[0.67px] border-line bg-[#F3F3E8] p-[13px] sm:flex-row sm:items-end sm:justify-between">
            <div class="w-full sm:w-[336px]">
              <label [for]="ids.limit" [class]="label">حد المتطوعين</label>
              <input [id]="ids.limit" type="number" inputmode="numeric" min="1" formControlName="limit" placeholder="مثال: 20"
                [class]="cls('limit') + ' disabled:cursor-not-allowed disabled:opacity-60'" />
              @if (bad('limit')) { <p [class]="err">{{ limitError() }}</p> }
            </div>
            <label class="flex h-[42px] cursor-pointer select-none items-center gap-2">
              <span class="text-[9px] font-bold leading-[14px] text-success">مفتوح (بدون حد أقصى)</span>
              <input type="checkbox" role="switch" class="peer sr-only" formControlName="open_limit" [attr.aria-checked]="openLimit()" />
              <span dir="ltr" aria-hidden="true"
                class="relative inline-flex h-[21px] w-[38px] shrink-0 items-center rounded-full p-[3px] transition peer-focus-visible:ring-[3px] peer-focus-visible:ring-primary-200"
                [class]="openLimit() ? 'bg-primary-600' : 'bg-[#D6DFD8]'">
                <span class="h-[15px] w-[15px] rounded-full bg-white shadow-[0_1px_4px_rgba(73,66,29,0.2)] transition-transform" [class.translate-x-[17px]]="openLimit()"></span>
              </span>
            </label>
          </div>

          <div>
            <span [class]="label" [id]="ids.cover">صورة الغلاف</span>
            <label class="relative flex min-h-[78px] cursor-pointer items-center justify-center gap-[11px] rounded-10 border-2 border-dashed border-[#A9C1B2] bg-[#FBFAF2] p-[15px] transition hover:bg-white focus-within:ring-[3px] focus-within:ring-primary-200"
              [class.!border-primary-600]="dragging()" [attr.aria-labelledby]="ids.cover"
              (dragover)="$event.preventDefault(); dragging.set(true)" (dragleave)="dragging.set(false)" (drop)="onDrop($event)">
              <input type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" (change)="onPick($event)" />
              @if (preview(); as src) {
                <img [src]="src" alt="صورة الغلاف" class="h-12 w-[72px] shrink-0 rounded-md object-cover" />
              }
              <app-icon name="pencil" [size]="20" class="shrink-0 text-primary-600" />
              <span class="flex min-w-0 flex-col gap-1">
                <span class="truncate text-[9px] font-extrabold leading-[14px] text-[#6D632C]">{{ coverTitle() }}</span>
                <span class="text-[7px] font-medium leading-[10px] text-muted">PNG أو JPG، ويفضل مقاس أفقي</span>
              </span>
            </label>
            @if (fileError()) { <p [class]="err">{{ fileError() }}</p> }
          </div>

          @if (error()) { <p class="rounded-lg bg-danger-soft px-3 py-2 text-[11px] text-danger-text" role="alert">{{ error() }}</p> }

          <div class="flex gap-3">
            <button type="submit" [class]="primaryBtn + ' flex-1'" [disabled]="saving()" [attr.aria-busy]="saving()">
              <span>{{ saving() ? 'جارٍ الحفظ…' : 'حفظ التجمع' }}</span>
              @if (saving()) {
                <span class="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
              } @else {
                <app-icon name="check" [size]="20" />
              }
            </button>
            <button type="button" [class]="secondaryBtn + ' w-[120px] sm:w-[167px]'" [disabled]="saving()" (click)="step.set(1)">
              <span>السابق</span><span aria-hidden="true">→</span>
            </button>
          </div>
        }
      </form>
    </app-dialog>
  `,
})
export class MeetupWizardDialogComponent {
  private fb = inject(FormBuilder);
  private meetups = inject(MeetupsService);
  private session = inject(SessionService);
  private notify = inject(NotifyService);

  open = model(false);
  /** null = create */
  meetup = input<Meetup | null>(null);
  saved = output<Meetup>();

  protected readonly label = ORG_LABEL + ' pb-[7px]';
  protected readonly textarea = ORG_TEXTAREA + ' h-[100px]';
  protected readonly err = ORG_ERROR;
  protected readonly primaryBtn = ORG_PRIMARY_BTN;
  protected readonly secondaryBtn = ORG_SECONDARY_BTN;
  protected readonly ids = (() => {
    const p = `mw${++seq}-`;
    return { title: p + 't', description: p + 'd', date: p + 'dt', time: p + 'tm', point: p + 'p', maps: p + 'm', meals: p + 'ml', benef: p + 'b', limit: p + 'l', cover: p + 'c' };
  })();

  step = signal<1 | 2>(1);
  saving = signal(false);
  error = signal('');
  file = signal<File | null>(null);
  fileError = signal('');
  dragging = signal(false);
  openLimit = signal(false);
  private objectUrl: string | null = null;
  private filePreview = signal<string | null>(null);

  isEdit = computed(() => !!this.meetup());
  heading = computed(() => (this.isEdit() ? 'تعديل التجمع' : 'إنشاء تجمع جديد'));
  currentCover = computed(() => {
    const m = this.meetup();
    return m?.attachments?.length ? firstImage(m.attachments, MEETUP_FALLBACK_IMAGE) : null;
  });
  preview = computed(() => this.filePreview() ?? (this.isEdit() ? this.currentCover() : null));
  coverTitle = computed(() => {
    const f = this.file();
    if (f) return f.name;
    return this.isEdit() && this.currentCover() ? 'تغيير صورة الغلاف الحالية' : 'اضغط أو اسحب صورة الغلاف هنا';
  });

  form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(300)]],
    description: [''],
    date: ['', Validators.required],
    time: ['', Validators.required],
    meeting_point: ['', [Validators.required, Validators.maxLength(500)]],
    google_maps_url: ['', optionalUrl],
    target_meals: [null as number | null, [Validators.min(0), Validators.pattern(/^\d+$/)]],
    beneficiaries_count: [null as number | null, [Validators.min(0), Validators.pattern(/^\d+$/)]],
    limit: [null as number | null, [Validators.min(1), Validators.pattern(/^\d+$/)]],
    open_limit: [false],
  });

  constructor() {
    // reset + prefill on every open
    effect(() => {
      if (this.open()) untracked(() => this.reset());
    });
    // the limit field is disabled while "open (no limit)" is on
    this.form.controls.open_limit.valueChanges.pipe(takeUntilDestroyed()).subscribe(on => this.applyOpenLimit(on));
    inject(DestroyRef).onDestroy(() => this.revoke());
  }

  private applyOpenLimit(on: boolean): void {
    this.openLimit.set(on);
    const c = this.form.controls.limit;
    if (on) c.disable({ emitEvent: false });
    else c.enable({ emitEvent: false });
  }

  cls(name: string): string {
    return ORG_INPUT + (this.bad(name) ? ' ' + ORG_INVALID : '');
  }

  bad(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  limitError(): string {
    if (this.form.controls.limit.hasError('belowAttendees')) return `لا يمكن أن يقل الحد عن عدد المسجلين (${this.meetup()?.number_of_attendees ?? 0})`;
    if (this.form.controls.limit.hasError('required')) return 'حددي حد المتطوعين أو فعّلي "مفتوح"';
    return 'رقم صحيح من 1 فأكثر';
  }

  private reset(): void {
    this.step.set(1);
    this.error.set('');
    this.fileError.set('');
    this.saving.set(false);
    this.dragging.set(false);
    this.setFile(null);
    const m = this.meetup();
    let open = false;
    if (m) {
      const d = new Date(m.date);
      const ok = !isNaN(d.getTime());
      open = m.number_of_needed_attendees == null || m.number_of_needed_attendees === 0;
      this.form.reset({
        title: ar(m.title_ar, m.title_en),
        description: ar(m.description_ar, m.description_en),
        date: ok ? toDateInput(d) : '',
        time: ok ? toTimeInput(d) : '',
        meeting_point: m.meeting_point || ar(m.location_ar, m.location_en),
        google_maps_url: m.google_maps_url ?? '',
        target_meals: m.target_meals ?? null,
        beneficiaries_count: m.beneficiaries_count ?? null,
        limit: open ? null : (m.number_of_needed_attendees ?? null),
        open_limit: open,
      }, { emitEvent: false });
    } else {
      this.form.reset({
        title: '', description: '', date: '', time: '', meeting_point: '', google_maps_url: '',
        target_meals: null, beneficiaries_count: null, limit: null, open_limit: false,
      }, { emitEvent: false });
    }
    this.applyOpenLimit(open);
  }

  private combinedDate(): Date | null {
    const { date, time } = this.form.getRawValue();
    if (!date || !time) return null;
    const d = new Date(`${date}T${time}:00`);
    return isNaN(d.getTime()) ? null : d;
  }

  next(): void {
    STEP1.forEach(k => this.form.controls[k].markAsTouched());
    const d = this.combinedDate();
    const m = this.meetup();
    const dateCtl = this.form.controls.date;
    // a new date can't be in the past (an ongoing meetup keeps its own date)
    const changed = !m || (d && new Date(m.date).getTime() !== d.getTime());
    if (d && changed && d.getTime() < Date.now()) dateCtl.setErrors({ ...(dateCtl.errors ?? {}), past: true });
    if (STEP1.some(k => this.form.controls[k].invalid)) return;
    this.step.set(2);
  }

  onPick(e: Event): void {
    const el = e.target as HTMLInputElement;
    this.takeFile(el.files?.[0] ?? null);
    el.value = '';
  }

  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.dragging.set(false);
    this.takeFile(e.dataTransfer?.files?.[0] ?? null);
  }

  private takeFile(f: File | null): void {
    this.fileError.set('');
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) return this.fileError.set('الصورة يجب أن تكون PNG أو JPG');
    if (f.size > MAX_COVER_MB * 1024 * 1024) return this.fileError.set(`أقصى حجم للصورة ${MAX_COVER_MB} ميجابايت`);
    this.setFile(f);
  }

  private setFile(f: File | null): void {
    this.revoke();
    this.file.set(f);
    this.objectUrl = f ? URL.createObjectURL(f) : null;
    this.filePreview.set(this.objectUrl);
  }

  private revoke(): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = null;
  }

  submit(): void {
    if (this.step() === 1) return this.next();
    if (this.saving()) return;
    const m = this.meetup();
    const v = this.form.getRawValue();
    const limitCtl = this.form.controls.limit;
    if (!v.open_limit) {
      if (v.limit === null || (v.limit as unknown) === '') limitCtl.setErrors({ required: true });
      else if (m && (m.number_of_attendees ?? 0) > Number(v.limit)) limitCtl.setErrors({ belowAttendees: true });
    }
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      if (STEP1.some(k => this.form.controls[k].invalid)) this.step.set(1);
      return;
    }
    const date = this.combinedDate();
    if (!date) return this.step.set(1);

    const num = (x: number | null) => (x === null || (x as unknown) === '' ? null : Number(x));
    // toFormData drops null values, so send '' to clear a field (the API maps '' to null)
    const clear = (x: number | null) => (x === null ? ('' as unknown as null) : x);
    const title = v.title.trim();
    const payload: Partial<MeetupPayload> = {
      title_ar: title,
      description_ar: v.description.trim(),
      date: date.toISOString(),
      meeting_point: v.meeting_point.trim(),
      google_maps_url: v.google_maps_url.trim(),
      target_meals: clear(num(v.target_meals)),
      beneficiaries_count: clear(num(v.beneficiaries_count)),
      number_of_needed_attendees: clear(v.open_limit ? null : num(v.limit)),
    };
    const files = this.file() ? [this.file()!] : [];

    let req: Observable<Meetup>;
    if (m) {
      // keep the meetup's duration when its start moves
      if (m.end_date) {
        const shift = date.getTime() - new Date(m.date).getTime();
        if (shift) payload.end_date = new Date(new Date(m.end_date).getTime() + shift).toISOString();
      }
      if (!m.title_en) payload.title_en = title;
      // a new cover replaces the old images so it becomes attachments[0]
      if (files.length) payload.keep_attachments = [];
      req = this.meetups.update(m._id, payload, files);
    } else {
      const gov = this.session.user()?.governorate;
      req = this.meetups.create({ ...payload, title_ar: title, title_en: title, date: date.toISOString(), ...(gov ? { governorate: gov } : {}) }, files);
    }

    this.saving.set(true);
    this.error.set('');
    req.subscribe({
      next: res => {
        this.saving.set(false);
        this.notify.success(m ? 'تم تعديل التجمع بنجاح' : 'تم إنشاء التجمع بنجاح');
        this.saved.emit(res);
        this.open.set(false);
      },
      error: (e: AppError) => {
        this.saving.set(false);
        this.error.set(e?.message || 'تعذر حفظ التجمع، حاولي مرة أخرى');
      },
    });
  }
}
