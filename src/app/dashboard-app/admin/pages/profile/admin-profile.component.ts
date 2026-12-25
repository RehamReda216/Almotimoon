import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService, NotifyService, SessionService } from '../../../../libs';
import { DialogComponent } from '../../../../libs/ui/design/dialog/dialog.component';
import { PasswordChecklistComponent } from '../../../../libs/ui/design/forms/choice-controls.component';
import { matchFields, strongPassword } from '../../../../libs/ui/design/forms/validators';
import { ConfirmService } from '../../../../libs/ui/confirm.service';
import { DASH_CARD, DASH_UI } from '../../../shared/dash-ui.components';
import { pictureUrl } from '../../../shared/dash-utils';

/** dash-prof1 / dash-prof2: name, email (needs the password), password, picture, delete account. */
@Component({
  selector: 'app-admin-profile',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...DASH_UI, ReactiveFormsModule, PasswordChecklistComponent, DialogComponent],
  template: `
    <dash-page-head size="lg" title="الملف الشخصي" subtitle="إدارة بياناتك الشخصية وكلمة المرور" />

    <div class="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,400fr)_minmax(0,820fr)]">
      <!-- identity card (right) -->
      <section [class]="card + ' flex flex-col items-center gap-4 px-6 py-8 text-center'">
        <div class="relative h-[110px] w-[110px]">
          <dash-avatar [name]="user()?.name ?? ''" [src]="avatar()" [size]="110" class="shadow-[0_8px_28px_rgba(55,98,77,0.25)]" />
          <label class="absolute left-1 top-[78px] grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-white text-primary-700 shadow-[0_2px_8px_rgba(0,0,0,0.12)] transition hover:bg-primary-50"
            [class.opacity-60]="uploading()" title="تغيير الصورة">
            <dash-icon name="camera" [size]="28" />
            <span class="sr-only">تغيير الصورة الشخصية</span>
            <input type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" [disabled]="uploading()" (change)="upload($event)" />
          </label>
        </div>
        <div>
          <p class="text-[17px] font-bold leading-[26px] text-ink-dash">{{ user()?.name }}</p>
          <p class="pt-[3px] text-[12px] leading-[18px] text-[#7A9E8A]" dir="ltr">{{ user()?.email }}</p>
        </div>
      </section>

      <div class="flex flex-col gap-4">
        <!-- basic data -->
        <form [class]="card + ' px-6 py-7 sm:px-8'" [formGroup]="info" (ngSubmit)="saveInfo()" dir="ltr" novalidate>
          <h2 class="text-left text-[18px] font-bold leading-[27px] text-ink-dash" dir="rtl">البيانات الأساسية</h2>
          <div class="grid grid-cols-1 gap-x-8 gap-y-5 pt-6 sm:grid-cols-2">
            <label class="block">
              <span class="lbl">الكنية</span>
              <input formControlName="last" class="line" dir="auto" autocomplete="family-name" />
            </label>
            <label class="block order-first sm:order-none">
              <span class="lbl">الاسم الأول</span>
              <input formControlName="first" class="line" dir="auto" autocomplete="given-name" [attr.aria-invalid]="info.controls.first.invalid && info.controls.first.touched" />
              @if (info.controls.first.invalid && info.controls.first.touched) { <span class="err">الاسم مطلوب</span> }
            </label>
            <label class="block sm:col-span-2">
              <span class="lbl">البريد الإلكتروني</span>
              <input formControlName="email" type="email" class="line !text-[#7A9E8A] focus:!text-ink-dash" dir="ltr" autocomplete="email" />
              @if (info.controls.email.invalid && info.controls.email.touched) { <span class="err">أدخل بريدًا إلكترونيًا صحيحًا</span> }
            </label>
            @if (emailChanged()) {
              <label class="block sm:col-span-2">
                <span class="lbl">كلمة المرور الحالية (لتأكيد تغيير البريد)</span>
                <input formControlName="emailPassword" type="password" class="box" autocomplete="current-password" dir="ltr" />
                @if (info.controls.emailPassword.invalid && info.controls.emailPassword.touched) { <span class="err">كلمة المرور مطلوبة لتغيير البريد</span> }
              </label>
            }
          </div>
          <div class="pt-6 text-left">
            <button type="submit" [disabled]="savingInfo() || !info.dirty"
              class="rounded-[40px] bg-ink-dash px-7 py-2.5 text-[14px] font-bold leading-[21px] text-white transition hover:bg-ink disabled:opacity-50">
              {{ savingInfo() ? 'جارٍ الحفظ…' : 'حفظ' }}
            </button>
          </div>
        </form>

        <!-- password -->
        <section [class]="card + ' px-6 py-6 sm:px-8'" dir="ltr">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-[16px] font-bold leading-6 text-ink-dash">كلمة المرور</h2>
            @if (pwOpen()) {
              <button type="button" (click)="closePw()" class="rounded-[40px] bg-[#FEF2F2] px-[18px] py-2 text-[13px] font-medium leading-5 text-[#E53935] hover:bg-[#FDE2E2]">إلغاء</button>
            } @else {
              <button type="button" (click)="pwOpen.set(true)" class="rounded-[40px] bg-ink-dash px-[18px] py-2 text-[13px] font-medium leading-5 text-white hover:bg-ink">تغيير كلمة المرور</button>
            }
          </div>
          @if (pwOpen()) {
            <form [formGroup]="pw" (ngSubmit)="savePw()" class="flex flex-col gap-4 pt-5" novalidate>
              @for (f of pwFields; track f.key) {
                <label class="block">
                  <span class="lbl">{{ f.label }}</span>
                  <span class="relative mt-1.5 block">
                    <input [formControlName]="f.key" [type]="show()[f.key] ? 'text' : 'password'" class="box !mt-0 pl-[42px]" placeholder="••••••••" dir="ltr" [attr.autocomplete]="f.auto" />
                    <button type="button" (click)="toggleShow(f.key)" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A9E8A] hover:text-primary-700" [attr.aria-label]="show()[f.key] ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'">
                      <dash-icon name="eye" [size]="14" />
                    </button>
                  </span>
                  @if (f.key === 'next') { <app-password-checklist class="mt-2" dir="rtl" [value]="pw.controls.next.value" /> }
                  @if (f.key === 'confirm' && pw.controls.confirm.hasError('passwordMismatch') && pw.controls.confirm.touched) { <span class="err">كلمتا المرور غير متطابقتين</span> }
                </label>
              }
              @if (pwError()) { <p class="err" role="alert" dir="rtl">{{ pwError() }}</p> }
              <button type="submit" [disabled]="savingPw() || pw.invalid"
                class="h-[45px] w-full rounded-xl bg-ink-dash text-[14px] font-bold leading-[21px] text-white transition hover:bg-ink disabled:opacity-50">
                {{ savingPw() ? 'جارٍ التحديث…' : 'تحديث كلمة المرور' }}
              </button>
            </form>
          }
        </section>

        <!-- delete account -->
        <section [class]="card + ' flex flex-wrap items-center justify-between gap-3 px-6 py-5 sm:px-8'" dir="ltr">
          <div dir="rtl" style="text-align:left">
            <h2 class="text-[16px] font-bold leading-6 text-ink-dash">حذف الحساب</h2>
            <p class="text-[12px] leading-[18px] text-[#7A9E8A]">يحذف حسابك نهائيًا ولا يمكن التراجع عنه.</p>
          </div>
          <button type="button" (click)="askDelete()" class="rounded-[40px] bg-[#FEF2F2] px-[18px] py-2 text-[13px] font-bold leading-5 text-[#E53935] hover:bg-[#FDE2E2]">حذف الحساب</button>
        </section>
      </div>
    </div>

    <app-dialog [(open)]="deleteOpen" size="sm" title="حذف الحساب" subtitle="أدخل كلمة المرور لتأكيد حذف حسابك نهائيًا.">
      <form id="delete-form" (ngSubmit)="confirmDelete()" class="space-y-2">
        <label class="block">
          <span class="lbl !text-right">كلمة المرور</span>
          <input [formControl]="deletePassword" type="password" class="box" autocomplete="current-password" dir="ltr" />
        </label>
        @if (deleteError()) { <p class="err !text-right" role="alert">{{ deleteError() }}</p> }
      </form>
      <div dialogFooter class="mt-6 flex gap-3">
        <button type="submit" form="delete-form" [disabled]="deleting() || (needsPassword() && !deletePassword.value)"
          class="h-11 rounded-[10px] bg-danger px-6 text-[15px] font-bold text-white hover:brightness-110 disabled:opacity-50">{{ deleting() ? 'جارٍ الحذف…' : 'حذف نهائي' }}</button>
        <button type="button" (click)="deleteOpen.set(false)" class="h-11 rounded-[10px] border border-line-input px-6 text-[15px] font-bold text-primary-700 hover:bg-primary-50">تراجع</button>
      </div>
    </app-dialog>
  `,
  styles: [`
    .lbl { display: block; text-align: left; font-size: 11px; font-weight: 500; line-height: 16px; letter-spacing: .44px; color: #7A9E8A; padding-bottom: 4px; }
    .line { display: block; width: 100%; border: 0; border-bottom: 1px solid rgba(55,98,77,.12); background: transparent; padding: 10px 0 8px; text-align: left;
      font-size: 14px; font-weight: 500; line-height: 21px; color: #1E3327; outline: none; box-shadow: none; }
    .line:focus { border-bottom-color: #4A8266; }
    .box { display: block; width: 100%; height: 46px; margin-top: 6px; border-radius: 12px; border: 1.33px solid rgba(55,98,77,.09); background: #fff;
      padding: 11px 16px; font-size: 14px; font-weight: 500; color: #1E3327; outline: none; }
    .box:focus { border-color: #9DC8B3; box-shadow: 0 0 0 3px #DEEDE6; }
    .box::placeholder { color: rgba(30,51,39,.5); }
    .err { display: block; padding-top: 4px; text-align: left; font-size: 11px; color: #A44A45; }
  `],
})
export class AdminProfileComponent implements OnInit {
  private auth = inject(AuthService);
  private session = inject(SessionService);
  private notify = inject(NotifyService);
  private confirm = inject(ConfirmService);

  readonly card = DASH_CARD;
  user = this.session.user;
  avatar = computed(() => pictureUrl(this.user()?.profilePicture));
  needsPassword = computed(() => (this.user()?.provider ?? 'local') === 'local');

  info = new FormGroup({
    first: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(60)] }),
    last: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(60)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    emailPassword: new FormControl('', { nonNullable: true }),
  });

  pw = new FormGroup(
    {
      current: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      next: new FormControl('', { nonNullable: true, validators: [Validators.required, strongPassword()] }),
      confirm: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    },
    { validators: matchFields('next', 'confirm') },
  );

  readonly pwFields = [
    { key: 'current' as const, label: 'كلمة المرور الحالية', auto: 'current-password' },
    { key: 'next' as const, label: 'كلمة المرور الجديدة', auto: 'new-password' },
    { key: 'confirm' as const, label: 'تأكيد كلمة المرور', auto: 'new-password' },
  ];

  emailValue = signal('');
  emailChanged = computed(() => !!this.user() && this.emailValue().trim().toLowerCase() !== (this.user()?.email ?? '').toLowerCase());
  savingInfo = signal(false);
  uploading = signal(false);
  pwOpen = signal(false);
  savingPw = signal(false);
  pwError = signal('');
  show = signal<Record<string, boolean>>({});
  deleteOpen = signal(false);
  deleting = signal(false);
  deleteError = signal('');
  deletePassword = new FormControl('', { nonNullable: true });

  constructor() {
    effect(() => {
      const u = this.user();
      if (u && !this.info.dirty) this.fill();
    });
    this.info.controls.email.valueChanges.subscribe(v => {
      this.emailValue.set(v);
      const ctrl = this.info.controls.emailPassword;
      ctrl.setValidators(this.emailChanged() && this.needsPassword() ? [Validators.required] : []);
      ctrl.updateValueAndValidity({ emitEvent: false });
    });
  }

  ngOnInit(): void {
    this.auth.loadProfile().subscribe({ error: () => undefined });
  }

  private fill(): void {
    const u = this.user();
    if (!u) return;
    const [first, ...rest] = (u.name ?? '').trim().split(/\s+/);
    this.info.reset({ first: first ?? '', last: rest.join(' '), email: u.email ?? '', emailPassword: '' });
    this.emailValue.set(u.email ?? '');
  }

  saveInfo(): void {
    this.info.markAllAsTouched();
    if (this.info.invalid) return;
    const v = this.info.getRawValue();
    const name = `${v.first.trim()} ${v.last.trim()}`.trim();
    const u = this.user();
    const tasks: (() => Promise<unknown>)[] = [];
    if (name !== (u?.name ?? '')) tasks.push(() => new Promise((res, rej) => this.auth.updateProfile({ name }).subscribe({ next: res, error: rej })));
    if (this.emailChanged()) tasks.push(() => new Promise((res, rej) => this.auth.changeEmail(v.email.trim(), v.emailPassword).subscribe({ next: res, error: rej })));
    if (!tasks.length) return;
    this.savingInfo.set(true);
    tasks.reduce((p, t) => p.then(t), Promise.resolve() as Promise<unknown>)
      .then(() => {
        this.savingInfo.set(false);
        this.info.markAsPristine();
        this.fill();
        this.confirm.success({ title: 'تم تعديل بياناتك بنجاح' });
      })
      .catch(err => { this.savingInfo.set(false); this.notify.error(err); });
  }

  upload(e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
      this.notify.error(null, 'اختر صورة JPG أو PNG أو WEBP حتى 5 MB');
      return;
    }
    this.uploading.set(true);
    this.auth.updateProfile({}, { profilePicture: file }).subscribe({
      next: () => { this.uploading.set(false); this.notify.success('تم تحديث الصورة'); },
      error: err => { this.uploading.set(false); this.notify.error(err); },
    });
  }

  toggleShow(k: string): void {
    this.show.update(s => ({ ...s, [k]: !s[k] }));
  }

  closePw(): void {
    this.pwOpen.set(false);
    this.pw.reset();
    this.pwError.set('');
  }

  savePw(): void {
    this.pw.markAllAsTouched();
    if (this.pw.invalid) return;
    const v = this.pw.getRawValue();
    this.savingPw.set(true);
    this.pwError.set('');
    this.auth.changePassword(v.current, v.next).subscribe({
      next: () => {
        this.savingPw.set(false);
        this.closePw();
        this.confirm.success({ title: 'تم تحديث كلمة المرور' });
      },
      error: (err: { message?: string }) => { this.savingPw.set(false); this.pwError.set(err?.message || 'تعذّر تحديث كلمة المرور.'); },
    });
  }

  async askDelete(): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'حذف الحساب',
      message: 'هل أنت متأكد من حذف حسابك نهائيًا؟',
      description: 'ستفقد صلاحيات الإدارة وكل بياناتك، ولا يمكن التراجع.',
      confirmText: 'متابعة الحذف',
      cancelText: 'تراجع',
      danger: true,
    });
    if (!ok) return;
    this.deletePassword.reset();
    this.deleteError.set('');
    if (this.needsPassword()) this.deleteOpen.set(true);
    else this.confirmDelete();
  }

  confirmDelete(): void {
    this.deleting.set(true);
    this.deleteError.set('');
    this.auth.deleteAccount(this.needsPassword() ? this.deletePassword.value : undefined).subscribe({
      next: () => { this.deleting.set(false); this.deleteOpen.set(false); },
      error: (err: { message?: string }) => { this.deleting.set(false); this.deleteError.set(err?.message || 'تعذّر حذف الحساب.'); },
    });
  }
}
