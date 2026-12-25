import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, concat, finalize, last } from 'rxjs';
import { User } from '../../../../libs/models/api.models';
import { AuthService, ProfileUpdate } from '../../../../libs/services/api/auth.service';
import { SessionService } from '../../../../libs/services/session.service';
import { AvatarComponent, ButtonComponent, ConfirmService, IconComponent, NotifyService } from '../../../../libs/ui/design';
import { mediaUrl } from '../../../../libs/utils/format';

const PHONE_PATTERN = /^\+?[\d\s-]{7,20}$/;
const MAX_IMAGE_MB = 10;

type Side = 'front' | 'back';

/** /profile/edit — vol-edit (desktop/tablet/mobile) + vol-edit-success. Shared by volunteers and organizers (org-edit). */
@Component({
  selector: 'app-profile-edit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, AvatarComponent, ButtonComponent, IconComponent],
  templateUrl: './profile-edit.component.html',
})
export class ProfileEditComponent implements OnInit, OnDestroy {
  private auth = inject(AuthService);
  private session = inject(SessionService);
  private notify = inject(NotifyService);
  private confirm = inject(ConfirmService);
  private fb = inject(FormBuilder);

  user = this.session.user;
  loading = signal(!this.session.user());
  saving = signal(false);
  backLink = computed(() => (this.session.role() === 'campaignOwner' ? '/organizer' : '/profile'));

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    title: ['', [Validators.maxLength(120)]],
    phone_number: ['', [Validators.pattern(PHONE_PATTERN)]],
    address: ['', [Validators.maxLength(300)]],
    email: [{ value: '', disabled: true }, [Validators.required, Validators.email]],
    email_password: [''],
    national_id: ['', [Validators.pattern(/^\d{14}$/)]],
  });
  editingEmail = signal(false);

  readonly sides: { key: Side; label: string }[] = [
    { key: 'front', label: 'صورة من الأمام' },
    { key: 'back', label: 'صورة من الخلف' },
  ];
  /** vol-edit input: h48, #DEEDE6 fill, #BEDACC border, r12. */
  readonly input =
    'h-12 w-full rounded-xl border border-line-input bg-primary-100 px-2.5 text-[16px] text-ink placeholder:text-primary-300 ' +
    'focus:border-primary-400 focus:outline-none focus:ring-[3px] focus:ring-primary-200/60 aria-[invalid=true]:border-danger';

  // ── images ──
  picture = signal<File | null>(null);
  picturePreview = signal<string | null>(null);
  idFiles = signal<Record<Side, File | null>>({ front: null, back: null });
  idPreviews = signal<Record<Side, string | null>>({ front: null, back: null });
  private objectUrls: string[] = [];

  avatarSrc = computed(() => this.picturePreview() ?? (this.user()?.profilePicture?.url ? mediaUrl(this.user()!.profilePicture) : null));
  existingId = computed<Record<Side, string | null>>(() => {
    const docs = this.user()?.ID_document ?? [];
    return { front: docs[0]?.url ? mediaUrl(docs[0]) : null, back: docs[1]?.url ? mediaUrl(docs[1]) : null };
  });

  ngOnInit(): void {
    if (this.user()) this.fill(this.user()!);
    this.auth.loadProfile().subscribe({
      next: u => {
        this.fill(u);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.notify.error(err);
      },
    });
  }

  ngOnDestroy(): void {
    this.objectUrls.forEach(u => URL.revokeObjectURL(u));
  }

  private fill(u: User): void {
    if (this.form.dirty) return;
    this.form.reset({
      name: u.name ?? '',
      title: u.title ?? '',
      phone_number: u.phone_number ?? '',
      address: u.address ?? '',
      email: u.email ?? '',
      email_password: '',
      national_id: u.national_id ?? '',
    });
  }

  invalid(name: 'name' | 'title' | 'phone_number' | 'address' | 'email' | 'email_password' | 'national_id'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  // ── email (PUT /users/me/email needs the password) ──
  toggleEmail(): void {
    const editing = !this.editingEmail();
    this.editingEmail.set(editing);
    const email = this.form.controls.email;
    const pwd = this.form.controls.email_password;
    if (editing) {
      email.enable();
      pwd.setValidators([Validators.required]);
    } else {
      email.reset(this.user()?.email ?? '');
      email.disable();
      pwd.reset('');
      pwd.clearValidators();
    }
    pwd.updateValueAndValidity();
  }

  // ── files ──
  private preview(file: File): string {
    const url = URL.createObjectURL(file);
    this.objectUrls.push(url);
    return url;
  }

  private checkImage(file: File | undefined): file is File {
    if (!file) return false;
    if (!file.type.startsWith('image/')) {
      this.notify.error('يرجى اختيار صورة');
      return false;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      this.notify.error(`حجم الصورة يجب ألا يتجاوز ${MAX_IMAGE_MB} ميجابايت`);
      return false;
    }
    return true;
  }

  onPicture(e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!this.checkImage(file)) return;
    this.picture.set(file);
    this.picturePreview.set(this.preview(file));
  }

  onIdImage(side: Side, e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!this.checkImage(file)) return;
    this.idFiles.update(f => ({ ...f, [side]: file }));
    this.idPreviews.update(p => ({ ...p, [side]: this.preview(file) }));
  }

  /**
   * PUT /users/profile replaces the whole ID_document array ([front, back]). When only one side changes,
   * re-send the other side from its current URL so it is kept.
   */
  private async idDocuments(): Promise<File[] | null> {
    const picked = this.idFiles();
    if (!picked.front && !picked.back) return [];
    const result: File[] = [];
    for (const side of ['front', 'back'] as Side[]) {
      const file = picked[side];
      if (file) {
        result.push(file);
        continue;
      }
      const url = this.existingId()[side];
      if (!url) {
        if (side === 'back') break; // front only is fine (index 0 = front)
        this.notify.error('اختر صورة البطاقة من الأمام أيضًا');
        return null;
      }
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error();
        const blob = await res.blob();
        result.push(new File([blob], `id-${side}.${(blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg')}`, { type: blob.type || 'image/jpeg' }));
      } catch {
        this.notify.error(`اختر صورة البطاقة من ${side === 'front' ? 'الأمام' : 'الخلف'} أيضًا`);
        return null;
      }
    }
    return result;
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const u = this.user();
    const v = this.form.getRawValue();
    const fields: ProfileUpdate = {};
    const trimmed = (s: string) => s.trim();
    if (trimmed(v.name) !== (u?.name ?? '')) fields.name = trimmed(v.name);
    if (trimmed(v.title) !== (u?.title ?? '')) fields.title = trimmed(v.title);
    if (trimmed(v.phone_number) && trimmed(v.phone_number) !== (u?.phone_number ?? '')) fields.phone_number = trimmed(v.phone_number);
    if (trimmed(v.address) !== (u?.address ?? '')) fields.address = trimmed(v.address);
    if (trimmed(v.national_id) !== (u?.national_id ?? '')) fields.national_id = trimmed(v.national_id);
    const newEmail = this.editingEmail() && trimmed(v.email).toLowerCase() !== (u?.email ?? '').toLowerCase() ? trimmed(v.email) : null;

    this.saving.set(true);
    const docs = await this.idDocuments();
    if (docs === null) {
      this.saving.set(false);
      return;
    }

    const calls: Observable<unknown>[] = [];
    if (newEmail) calls.push(this.auth.changeEmail(newEmail, v.email_password));
    if (Object.keys(fields).length || this.picture() || docs.length) {
      calls.push(this.auth.updateProfile(fields, { profilePicture: this.picture(), ID_document: docs }));
    }
    if (!calls.length) {
      this.saving.set(false);
      this.notify.info('لا توجد تغييرات للحفظ');
      return;
    }

    concat(...calls)
      .pipe(last(), finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.picture.set(null);
          this.picturePreview.set(null);
          this.idFiles.set({ front: null, back: null });
          this.idPreviews.set({ front: null, back: null });
          if (this.editingEmail()) this.toggleEmail();
          this.form.markAsPristine();
          const fresh = this.user();
          if (fresh) this.fill(fresh);
          void this.confirm.success({ title: 'تم تعديل بياناتك بنجاح' });
        },
        error: err => this.notify.error(err),
      });
  }
}
