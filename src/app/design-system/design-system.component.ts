import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Meetup, Review } from '../libs/models/api.models';
import {
  ConfirmService, DS_ASSETS, DS_COMPONENTS, ICON_REGISTRY, HEROICONS, IconName, NotifyService, SegmentOption, SelectOption,
  RadioCardOption, exportCsv, matchFields, printElement, strongPassword, otpCode, hijriDay, gregorianDate, timeRange, timeAgo,
} from '../libs/ui/design';

const now = Date.now();
const day = 86_400_000;

const SAMPLE: Meetup = {
  _id: 'demo1',
  title_ar: 'تجمع رمضان الخيري',
  description_ar: 'مبادرة مكتملة شارك فيها أهل الحي لتجهيز وجبات الإفطار وتوزيعها.',
  date: new Date(now + 3 * day).toISOString(),
  end_date: new Date(now + 3 * day + 3 * 3_600_000).toISOString(),
  governorate: 'القاهرة',
  meeting_point: 'ساحة الحي، الرياض',
  location_ar: 'حي السلامة',
  google_maps_url: 'https://maps.google.com',
  number_of_needed_attendees: 10,
  number_of_attendees: 8,
  remaining_spots: 2,
  target_meals: 320,
  beneficiaries_count: 200,
  state: 'upcoming',
  registration_open: true,
  attachments: [{ url: DS_ASSETS.placeholders.meetup1 }],
};

const REVIEWS: Review[] = [
  { _id: 'r1', rating: 5, comment: 'تجربة رائعة، شعرت بقيمة العطاء الحقيقي مع فريق رائع.', status: 'published', createdAt: new Date(now - 2 * day).toISOString(), user: { _id: 'u1', name: 'أحمد السعيد' } },
  { _id: 'r2', rating: 4, comment: 'تنظيم ممتاز وأجواء أخوية، أتمنى المشاركة مرة أخرى.', status: 'published', createdAt: new Date(now - 60 * day).toISOString(), user: { _id: 'u2', name: 'سارة محمود' } },
];

/** Living style guide: every design-system component and state. Route: /design-system */
@Component({
  selector: 'app-design-system',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, FormsModule, ...DS_COMPONENTS],
  host: { class: 'block bg-page pb-24' },
  styles: [
    `
      section { padding: 32px 0; border-bottom: 1px solid #dce8df; }
      h2.ds-h { font-size: 22px; font-weight: 800; color: #254133; margin-bottom: 16px; }
      h3.ds-sub { font-size: 14px; font-weight: 700; color: #4a8266; margin: 18px 0 10px; }
      .swatch { width: 100%; height: 56px; border-radius: 12px; border: 1px solid rgba(0,0,0,.06); }
    `,
  ],
  template: `
    <div class="container-content px-4 pt-6 md:px-8 lg:px-0">
      <h1 class="text-[36px] font-extrabold text-ink">نظام التصميم · مطْعِمُون</h1>
      <p class="text-paragraph2 text-muted">كل المكونات المشتركة وحالاتها. التوثيق في figma-exports/FOUNDATION.md</p>

      <!-- tokens -->
      <section id="tokens">
        <h2 class="ds-h">الألوان</h2>
        <div class="grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-11">
          @for (c of colors; track c[0]) {
            <div><div class="swatch" [class]="c[1]"></div><p class="pt-1 text-[11px] text-ink" dir="ltr">{{ c[0] }}</p></div>
          }
        </div>
        <h3 class="ds-sub">الخطوط</h3>
        <div class="space-y-2 text-ink">
          <p class="text-h4">h4 · التجمعات القادمة</p>
          <p class="text-section-title">section-title · التجمعات السابقة</p>
          <p class="text-subtitle">subtitle · خدمة بسيطة ..... اجر عظيم</p>
          <p class="text-nav text-primary-700">nav · الرئيسية</p>
          <p class="text-paragraph">paragraph · نص فقرة</p>
          <p class="text-paragraph2">paragraph2 · نص فقرة صغير</p>
          <p class="text-label">label · عنوان حقل</p>
          <p class="text-field-label">field-label · الاسم الكامل</p>
          <p class="text-caption text-muted">caption · وصف صغير</p>
          <p class="font-roboto text-numbers">numbers · 1,234</p>
        </div>
      </section>

      <!-- icons -->
      <section id="icons">
        <h2 class="ds-h">الأيقونات ({{ figmaIcons.length + heroIcons.length }})</h2>
        <div class="grid grid-cols-4 gap-2 sm:grid-cols-8 lg:grid-cols-12">
          @for (n of figmaIcons; track n) {
            <div class="flex flex-col items-center gap-1 rounded-lg bg-white p-2 text-primary-700" [title]="n">
              <app-icon [name]="n" [size]="28" /><span class="w-full truncate text-center text-[9px] text-muted" dir="ltr">{{ n }}</span>
            </div>
          }
          @for (n of heroIcons; track n) {
            <div class="flex flex-col items-center gap-1 rounded-lg bg-primary-50 p-2 text-primary-700" [title]="n">
              <app-icon [name]="n" [size]="24" /><span class="w-full truncate text-center text-[9px] text-muted" dir="ltr">{{ n }}</span>
            </div>
          }
        </div>
      </section>

      <!-- buttons -->
      <section id="buttons">
        <h2 class="ds-h">الأزرار</h2>
        @for (v of buttonVariants; track v) {
          <h3 class="ds-sub" dir="ltr">appBtn="{{ v }}"</h3>
          <div class="flex flex-wrap items-center gap-3 rounded-xl" [class]="v === 'story' ? 'bg-primary-700 p-3' : ''">
            <button [appBtn]="v" size="lg">انضم للتجمع</button>
            <button [appBtn]="v" size="md">حفظ التغييرات</button>
            <button [appBtn]="v" size="sm">إلغاء</button>
            <button [appBtn]="v" size="xs">صغير</button>
            <button [appBtn]="v" disabled>غير مفعل</button>
            <button [appBtn]="v" [loading]="true">جاري الحفظ</button>
          </div>
        }
        <h3 class="ds-sub">pill / block / anchor</h3>
        <div class="flex max-w-md flex-col gap-3">
          <button appBtn shape="pill">زر دائري</button>
          <a appBtn="secondary" block href="#buttons">رابط بشكل زر</a>
        </div>
      </section>

      <!-- forms -->
      <section id="forms">
        <h2 class="ds-h">عناصر النماذج</h2>
        <form [formGroup]="form" class="grid gap-6 md:grid-cols-2" (ngSubmit)="submit()">
          <app-text-field formControlName="name" label="الاسم الكامل" placeholder="مثال: أحمد محمد" required hint="كما في البطاقة" />
          <app-text-field formControlName="email" type="email" label="البريد الإلكتروني" placeholder="name@example.com" icon="envelope" success="البريد متاح" />
          <div>
            <app-password-field formControlName="password" label="كلمة المرور" variant="auth" />
            <app-password-checklist class="mt-2" [value]="form.controls.password.value" />
          </div>
          <app-password-field formControlName="confirm" label="تأكيد كلمة المرور" variant="auth" placeholder="أعد كتابة كلمة المرور" />
          <app-select-field formControlName="governorate" label="المحافظة" placeholder="اختر المحافظة" [options]="governorates" searchable />
          <app-select-field formControlName="sort" look="filter" [options]="sorts" label="ترتيب (filter)" />
          <app-textarea-field formControlName="notes" label="ملاحظات" placeholder="اكتب ملاحظتك..." [maxlength]="200" counter />
          <app-radio-cards formControlName="applicant_type" label="نوع المنظم" [options]="applicantTypes" />
          <app-file-drop formControlName="files" label="صور البطاقة (أمام / خلف)" multiple accept="image/*,application/pdf" [maxSizeMb]="5" />
          <div class="space-y-4">
            <p class="text-field-label text-ink">رمز التحقق (OTP)</p>
            <app-otp-input formControlName="otp" (completed)="notify.info('الرمز: ' + $event)" />
            <app-checkbox formControlName="terms">أوافق على الشروط والأحكام</app-checkbox>
          </div>
          <div class="md:col-span-2 flex flex-wrap items-center gap-3">
            <button appBtn type="submit">إرسال (يعرض الأخطاء)</button>
            <button appBtn="outline" type="button" (click)="form.reset()">إعادة تعيين</button>
            <button appBtn="soft" type="button" (click)="toggleDisabled()">{{ form.disabled ? 'تفعيل' : 'تعطيل' }} النموذج</button>
          </div>
        </form>
        <h3 class="ds-sub">labeled select (meetups governorate)</h3>
        <div class="max-w-xs"><app-select-field look="labeled" caption="المحافظة" [options]="governorates" [(ngModel)]="gov" placeholder="جميع المحافظات" /></div>
      </section>

      <!-- display -->
      <section id="display">
        <h2 class="ds-h">عناوين الأقسام</h2>
        <app-section-heading title="التجمعات السابقة" subtitle="أثرٌ باقٍ تحكيه صور اللقاء وكلمات المتطوعين" />
        <div class="h-6"></div>
        <app-section-heading title="التجمعات القادمة" lines="solid" />
        <div class="h-6"></div>
        <app-section-heading title="التجمعات الحالية في" lines="none">
          <app-select-field look="labeled" caption="المحافظة" [options]="governorates" [(ngModel)]="gov" placeholder="جميع المحافظات" />
        </app-section-heading>

        <h3 class="ds-sub">بطاقات الإحصائيات</h3>
        <div class="grid gap-4 md:grid-cols-3">
          <app-stats-card variant="outline" [image]="assets.stats.meals" value="1,234" label="الوجبات المشاركة" />
          <app-stats-card variant="raised" icon="calendar" label="التجمعات القادمة" value="3" caption="لقاءات هذا الأسبوع" />
          <app-stats-card variant="dash" icon="users" label="المتطوعون" value="3,842" [delta]="14" caption="مقارنةً بالشهر الماضي" />
        </div>

        <h3 class="ds-sub">الشارات</h3>
        <div class="flex flex-wrap items-center gap-2">
          @for (t of pillTones; track t) { <app-pill [tone]="t">{{ t }}</app-pill> }
          <app-pill tone="overlay" size="lg">متبقي 2 متطوع</app-pill>
          <app-pill tone="success" size="sm" dot>تم</app-pill>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          @for (s of states; track s) { <app-status-pill [state]="s" /> }
        </div>

        <h3 class="ds-sub">الفلاتر والتبويبات</h3>
        <div class="flex flex-col items-start gap-4">
          <app-segmented look="status" [options]="statusOptions" [(value)]="status" ariaLabel="حالة التجمع" />
          <div class="w-80"><app-segmented look="source" block [options]="sourceOptions" [(value)]="source" /></div>
          <app-segmented look="tabs" [options]="tabOptions" [(value)]="tab" />
        </div>

        <h3 class="ds-sub">التقييم</h3>
        <div class="flex flex-wrap items-center gap-6">
          <app-star-rating [value]="4.5" />
          <app-star-rating editable [(value)]="rating" [size]="32" />
          <span class="text-ink">{{ rating() }} / 5</span>
        </div>

        <h3 class="ds-sub">الصور الشخصية</h3>
        <div class="flex flex-wrap items-end gap-4">
          <app-avatar [src]="assets.placeholders.avatar" name="أحمد السعيد" [size]="80" ring="page" />
          <app-avatar name="أحمد" [size]="60" online />
          <app-avatar name="سارة محمود" [size]="40" />
          <app-avatar name="أحمد" [size]="32" shape="rounded" ring="thin" />
        </div>

        <h3 class="ds-sub">شريط التقدم</h3>
        <div class="grid max-w-lg gap-3">
          <app-progress-bar [value]="70" label="اكتمال الملف الشخصي" showValue />
          <app-progress-bar [value]="45" tone="mid" size="sm" />
          <app-progress-bar [value]="28" tone="gold" size="sm" />
        </div>

        <h3 class="ds-sub">ترقيم الصفحات</h3>
        <app-ds-pagination [page]="page()" [totalPages]="12" (pageChange)="page.set($event)" />

        <h3 class="ds-sub">حالة فارغة / هيكل تحميل</h3>
        <div class="grid gap-4 md:grid-cols-3">
          <app-ds-empty title="لا توجد تجمعات بعد" text="عندما تنضم إلى تجمع سيظهر هنا."><button appBtn size="sm">استكشف التجمعات</button></app-ds-empty>
          <app-skeleton variant="meetup-card" />
          <div><app-skeleton variant="list" [rows]="3" /><app-skeleton class="h-6 w-40" /></div>
        </div>
      </section>

      <!-- meetup cards -->
      <section id="cards">
        <h2 class="ds-h">بطاقات التجمعات</h2>
        <h3 class="ds-sub">home</h3>
        <div class="grid gap-6 md:grid-cols-2"><app-gathering-card [meetup]="sample" variant="home" [linkTo]="null" /></div>
        <h3 class="ds-sub">upcoming</h3>
        <div class="max-w-[605px]"><app-gathering-card [meetup]="sample" variant="upcoming" [linkTo]="null" (join)="notify.success('تم التسجيل')" /></div>
        <h3 class="ds-sub">past</h3>
        <div class="grid gap-6 md:grid-cols-3"><app-gathering-card [meetup]="pastSample" variant="past" [reviews]="reviews" [linkTo]="null" /></div>
        <h3 class="ds-sub">organizer (mine / compact / other)</h3>
        <div class="grid gap-6 lg:grid-cols-[555px_360px]">
          <app-gathering-card [meetup]="ongoingSample" variant="organizer" [linkTo]="null" (attendance)="notify.info('كشف الحضور')" />
          <app-gathering-card [meetup]="sample" variant="organizer" compact [linkTo]="null" />
          <app-gathering-card [meetup]="sample" variant="organizer" [mine]="false" [linkTo]="null" />
        </div>
      </section>

      <!-- dialogs -->
      <section id="dialogs">
        <h2 class="ds-h">النوافذ والإشعارات</h2>
        <div class="flex flex-wrap gap-3">
          <button appBtn (click)="guide.set(true)">نافذة (ModalShell)</button>
          <button appBtn="danger" (click)="askDanger()">تأكيد إلغاء (org-d4)</button>
          <button appBtn="success" (click)="askPublish()">تأكيد نشر (org-d8)</button>
          <button appBtn="outline" (click)="askUser()">تعطيل حساب (org-d6)</button>
          <button appBtn="soft" (click)="askPrompt()">إدخال سبب</button>
          <button appBtn="secondary" (click)="confirm.success({ title: 'تم تعديل بياناتك بنجاح' })">نجاح (badge)</button>
          <button appBtn="secondary" (click)="successSimple()">نجاح (simple)</button>
          <button appBtn="link" (click)="notify.success('تم الحفظ بنجاح')">Toast نجاح</button>
          <button appBtn="link" (click)="notify.error(null, 'حدث خطأ ما')">Toast خطأ</button>
        </div>
        <app-dialog [(open)]="guide" eyebrow="قبل أن تبدأ" title="دليل المتطوع السريع" subtitle="خطوات بسيطة تساعدك على خوض تجربة تطوعية ناجحة." size="sm">
          <ol class="list-decimal space-y-2 ps-5 text-paragraph2 text-ink">
            <li>احضر قبل الموعد بـ 15 دقيقة.</li>
            <li>التزم بتعليمات المنظم وبالمهمة المحددة لك.</li>
            <li>حافظ على النظافة واحترام المستفيدين.</li>
          </ol>
          <div dialogFooter class="pt-6"><button appBtn block (click)="guide.set(false)">فهمت، لنبدأ معًا</button></div>
        </app-dialog>
      </section>

      <!-- helpers -->
      <section id="helpers">
        <h2 class="ds-h">أدوات مساعدة</h2>
        <ul class="space-y-1 text-paragraph2 text-ink">
          <li><code dir="ltr">hijriDay()</code> → {{ fmt.hijriDay }}</li>
          <li><code dir="ltr">gregorianDate()</code> → {{ fmt.gregorian }}</li>
          <li><code dir="ltr">timeRange()</code> → {{ fmt.range }}</li>
          <li><code dir="ltr">timeAgo()</code> → {{ fmt.ago2d }} · {{ fmt.ago2m }}</li>
        </ul>
        <div #printable class="mt-4 rounded-xl bg-white p-4">
          <p class="text-label text-ink">جدول تجريبي للتصدير</p>
          <table class="mt-2 w-full text-right text-[13px]">
            <tr class="text-muted"><th>الاسم</th><th>النقاط</th></tr>
            @for (r of exportRows; track r.name) { <tr><td>{{ r.name }}</td><td>{{ r.points }}</td></tr> }
          </table>
        </div>
        <div class="mt-3 flex gap-3">
          <button appBtn="outline" size="sm" (click)="csv()"><app-icon name="arrow-down-tray" [size]="18" /> تصدير Excel</button>
          <button appBtn="outline" size="sm" (click)="print(printable)"><app-icon name="printer" [size]="18" /> طباعة / PDF</button>
        </div>
      </section>
    </div>
  `,
})
export class DesignSystemComponent {
  readonly confirm = inject(ConfirmService);
  readonly notify = inject(NotifyService);
  readonly assets = DS_ASSETS;
  readonly sample = SAMPLE;
  readonly reviews = REVIEWS;
  readonly pastSample: Meetup = { ...SAMPLE, _id: 'demo2', date: new Date(now - 20 * day).toISOString(), state: 'completed', number_of_attendees: 30, attachments: [{ url: DS_ASSETS.placeholders.meetup3 }] };
  readonly ongoingSample: Meetup = { ...SAMPLE, _id: 'demo3', state: 'ongoing', attendance_taken: false, attachments: [{ url: DS_ASSETS.placeholders.meetup4 }] };

  readonly figmaIcons = Object.keys(ICON_REGISTRY) as IconName[];
  readonly heroIcons = Object.keys(HEROICONS) as IconName[];
  readonly buttonVariants = ['primary', 'secondary', 'story', 'outline', 'soft', 'link', 'success', 'danger', 'danger-outline', 'auth', 'gold'] as const;
  readonly pillTones = ['green', 'soft', 'mint', 'beige', 'waiting', 'success', 'danger', 'gray', 'white'] as const;
  readonly states = ['upcoming', 'ongoing', 'completed', 'cancelled'] as const;
  readonly colors: [string, string][] = [
    ['primary-50', 'bg-primary-50'], ['primary-100', 'bg-primary-100'], ['primary-300', 'bg-primary-300'], ['primary-500', 'bg-primary-500'],
    ['primary-600', 'bg-primary-600'], ['primary-700', 'bg-primary-700'], ['ink', 'bg-ink'], ['page', 'bg-page'], ['card', 'bg-card'],
    ['paper', 'bg-paper'], ['secondary-600', 'bg-secondary-600'], ['line', 'bg-line'], ['muted', 'bg-muted'], ['danger', 'bg-danger'],
    ['danger-soft', 'bg-danger-soft'], ['success', 'bg-success'], ['success-soft', 'bg-success-soft'], ['warning-soft', 'bg-warning-soft'],
    ['star', 'bg-star'], ['brand', 'bg-brand'], ['brand-soft', 'bg-brand-soft'], ['dash-nav-active', 'bg-dash-nav-active'],
  ];

  readonly governorates: SelectOption[] = ['القاهرة', 'الجيزة', 'الإسكندرية', 'الدقهلية', 'الشرقية', 'أسيوط', 'أسوان'].map(g => ({ value: g, label: g }));
  readonly sorts: SelectOption[] = [{ value: 'newest', label: 'الأحدث تاريخاً' }, { value: 'oldest', label: 'الأقدم تاريخاً' }];
  readonly applicantTypes: RadioCardOption[] = [
    { value: 'individual', label: 'فرد', description: 'منظم مستقل' },
    { value: 'restaurant', label: 'مطعم', description: 'مطعم أو جهة' },
  ];
  readonly statusOptions: SegmentOption[] = [
    { value: 'all', label: 'الكل', count: 3 }, { value: 'ongoing', label: 'نشط وقائم', count: 2 },
    { value: 'completed', label: 'تم', count: 1 }, { value: 'cancelled', label: 'ملغي', count: 0 },
  ];
  readonly sourceOptions: SegmentOption[] = [{ value: 'mine', label: 'تجمعاتي', count: 3 }, { value: 'others', label: 'تجمعات أخرى', count: 5 }];
  readonly tabOptions: SegmentOption[] = [{ value: 'all', label: 'الكل', count: 12 }, { value: 'suggestion', label: 'اقتراحات', count: 7 }, { value: 'complaint', label: 'شكاوى', count: 5 }];

  status = signal<string | null>('all');
  source = signal<string | null>('mine');
  tab = signal<string | null>('all');
  rating = signal<number | null>(3);
  page = signal(3);
  guide = signal(false);
  gov: string | null = null;

  readonly fmt = {
    hijriDay: hijriDay(SAMPLE.date),
    gregorian: gregorianDate(SAMPLE.date),
    range: timeRange(SAMPLE.date, SAMPLE.end_date),
    ago2d: timeAgo(new Date(now - 2 * day)),
    ago2m: timeAgo(new Date(now - 62 * day)),
  };
  readonly exportRows = [{ name: 'أحمد السعيد', points: 120 }, { name: 'سارة محمود', points: 95 }, { name: 'محمد علي', points: 80 }];

  private fb = inject(FormBuilder);
  form = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, strongPassword()]],
      confirm: ['', Validators.required],
      governorate: this.fb.control<string | null>(null, Validators.required),
      sort: this.fb.control<string | null>('newest'),
      notes: [''],
      applicant_type: this.fb.control<string | null>('individual'),
      files: this.fb.control<File[]>([]),
      otp: ['', otpCode(4)],
      terms: [false, Validators.requiredTrue],
    },
    { validators: matchFields('password', 'confirm') },
  );

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.valid) this.notify.success('النموذج صالح');
  }
  toggleDisabled(): void {
    this.form.disabled ? this.form.enable() : this.form.disable();
  }

  async askDanger(): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'إلغاء التجمع', message: 'هل أنت متأكدة من إلغاء التجمع؟',
      description: 'سيتم تحديث حالة التجمع ولن يتمكن المتطوعون من التسجيل.', confirmText: 'متابعة الإلغاء', cancelText: 'تراجع', danger: true,
    });
    this.notify.info(ok ? 'تم التأكيد' : 'تم التراجع');
  }
  askPublish(): void {
    this.confirm.ask({ title: 'نشر التقييم', message: 'هل تريد نشر هذا التقييم الآن؟', description: 'سيظهر التقييم للجميع في صفحة التجمع.', confirmText: 'نعم، نشر الآن' });
  }
  askUser(): void {
    this.confirm.ask({ title: 'تعطيل الحساب', message: 'هل تريد تعطيل حساب هذا المتطوع؟', icon: 'user-x', confirmText: 'تعطيل الحساب', danger: true });
  }
  async askPrompt(): Promise<void> {
    const reason = await this.confirm.prompt({ title: 'رفض الطلب', message: 'يرجى توضيح سبب الرفض', label: 'السبب', required: true, danger: true, confirmText: 'رفض' });
    if (reason) this.notify.info(reason);
  }
  async successSimple(): Promise<void> {
    const r = await this.confirm.success({
      variant: 'simple', title: 'تم التسجيل بنجاح!', message: 'مرحبًا بك في مطْعِمُون، يمكنك الآن الانضمام إلى التجمعات.',
      actionText: 'ابدأ الآن', secondaryText: 'العودة للصفحة الرئيسية',
    });
    this.notify.info(String(r));
  }
  csv(): void {
    exportCsv('volunteers', this.exportRows, [{ header: 'الاسم', value: r => r.name }, { header: 'النقاط', value: r => r.points }]);
  }
  print(el: HTMLElement): void {
    printElement(el, 'تقرير المتطوعين');
  }
}
