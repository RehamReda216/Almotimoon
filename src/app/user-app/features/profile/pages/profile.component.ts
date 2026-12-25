import { NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Blog, Kitchen, Meal, Meetup, Order, OrderStatus, Pagination } from '../../../../libs/models/api.models';
import { AuthService } from '../../../../libs/services/api/auth.service';
import { BlogsService, MeetupsService, OrdersService } from '../../../../libs/services/api/content.services';
import { SessionService } from '../../../../libs/services/session.service';
import { ConfirmService } from '../../../../libs/ui/confirm.service';
import { NotifyService } from '../../../../libs/ui/notify.service';
import { BadgeComponent, EmptyStateComponent, LoaderComponent, ModalComponent, PaginationComponent } from '../../../../libs/ui/ui.components';
import { FORMAT_PIPES } from '../../../../libs/utils/format';
import { ORDER_STATUS_CLASSES, ORDER_STATUS_LABELS, ROLE_LABELS, TRUST_MARKS_TO_VERIFY } from '../../../../libs/utils/labels';

export type ProfileTab = 'orders' | 'meetups' | 'organizer' | 'blogs';

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const PHONE_PATTERN = /^\+?[\d\s-]{7,20}$/;

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const p = group.get('password')?.value;
  const c = group.get('confirm')?.value;
  return p && p !== c ? { mismatch: true } : null;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    NgClass, NgTemplateOutlet, RouterLink, ReactiveFormsModule,
    ModalComponent, LoaderComponent, EmptyStateComponent, PaginationComponent, BadgeComponent,
    ...FORMAT_PIPES,
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
})
export class ProfileComponent implements OnInit {
  session = inject(SessionService);
  private auth = inject(AuthService);
  private ordersApi = inject(OrdersService);
  private meetupsApi = inject(MeetupsService);
  private blogsApi = inject(BlogsService);
  private notify = inject(NotifyService);
  private confirm = inject(ConfirmService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  readonly roleLabels = ROLE_LABELS;
  readonly statusLabels = ORDER_STATUS_LABELS;
  readonly statusClasses = ORDER_STATUS_CLASSES;
  readonly trustTarget = TRUST_MARKS_TO_VERIFY;
  readonly statusOptions = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];

  user = this.session.user;
  isOrganizer = computed(() => this.session.hasRole('campaignOwner', 'admin'));
  isWriter = computed(() => this.session.hasRole('contentCreator', 'admin'));

  tab = signal<ProfileTab>('orders');

  completion = computed(() => {
    const u = this.user();
    if (!u) return 0;
    const checks = [!!u.phone_number, !!u.address, !!u.profilePicture?.url, (u.ID_document?.length ?? 0) > 0];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  });

  // ── orders ────────────────────────────────────────────────────────────
  orders = signal<Order[]>([]);
  ordersPagination = signal<Pagination | null>(null);
  ordersLoading = signal(false);
  statusFilter = signal<OrderStatus | ''>('');
  ordersPage = 1;
  busyOrderId = signal<string | null>(null);

  completedOrdersCount = signal(0);
  mealsDelivered = signal(0);

  // ── registered meetups ────────────────────────────────────────────────
  registered = signal<Meetup[]>([]);
  registeredLoading = signal(false);
  upcomingRegistered = computed(() => this.registered().filter(m => new Date(m.date) >= new Date()));
  pastRegistered = computed(() => this.registered().filter(m => new Date(m.date) < new Date()));

  // ── organizer ─────────────────────────────────────────────────────────
  hosted = signal<Meetup[]>([]);
  hostedPagination = signal<Pagination | null>(null);
  hostedLoading = signal(false);

  // ── blogs ─────────────────────────────────────────────────────────────
  blogs = signal<Blog[]>([]);
  blogsPagination = signal<Pagination | null>(null);
  blogsLoading = signal(false);

  // ── edit modal ────────────────────────────────────────────────────────
  editOpen = signal(false);
  saving = signal(false);
  locating = signal(false);
  picturePreview = signal<string | null>(null);
  pictureFile: File | null = null;
  idFiles = signal<File[]>([]);

  editForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    phone_number: ['', [Validators.pattern(PHONE_PATTERN)]],
    address: ['', [Validators.maxLength(300)]],
    passwords: this.fb.nonNullable.group(
      {
        password: ['', [Validators.pattern(PASSWORD_PATTERN)]],
        confirm: [''],
      },
      { validators: passwordsMatch },
    ),
  });

  ngOnInit(): void {
    const tab = this.route.snapshot.queryParamMap.get('tab') as ProfileTab | null;
    if (tab && ['orders', 'meetups', 'organizer', 'blogs'].includes(tab)) this.tab.set(tab);

    this.auth.loadProfile().subscribe({
      next: () => {
        this.loadRegistered();
        if (this.tab() === 'organizer' && !this.isOrganizer()) this.tab.set('orders');
        if (this.tab() === 'blogs' && !this.isWriter()) this.tab.set('orders');
        if (this.isOrganizer()) this.loadHosted();
        if (this.isWriter()) this.loadBlogs();
      },
      error: err => this.notify.error(err),
    });
    this.loadOrders();
    this.loadOrderStats();
  }

  setTab(tab: ProfileTab): void {
    this.tab.set(tab);
    this.router.navigate([], { queryParams: { tab }, replaceUrl: true });
  }

  // ── orders ────────────────────────────────────────────────────────────
  loadOrders(page = this.ordersPage): void {
    this.ordersPage = page;
    this.ordersLoading.set(true);
    this.ordersApi
      .mine({ page, per_page: 10, status: this.statusFilter() || undefined })
      .pipe(finalize(() => this.ordersLoading.set(false)))
      .subscribe({
        next: res => {
          this.orders.set(res.items);
          this.ordersPagination.set(res.pagination);
        },
        error: err => this.notify.error(err),
      });
  }

  loadOrderStats(): void {
    this.ordersApi.mine({ status: 'completed', per_page: 100 }).subscribe({
      next: res => {
        this.completedOrdersCount.set(res.pagination?.total ?? res.items.length);
        this.mealsDelivered.set(res.items.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0), 0));
      },
      error: () => undefined,
    });
  }

  onStatusFilter(value: string): void {
    this.statusFilter.set(value as OrderStatus | '');
    this.loadOrders(1);
  }

  kitchenName(order: Order): string {
    const k = order.kitchen_id as Kitchen | string;
    return typeof k === 'string' ? '' : k.name_ar || k.name_en || '';
  }

  itemsSummary(order: Order): string {
    return order.items
      .map(i => {
        const meal = i.meal_id as Meal | string;
        const name = typeof meal === 'string' ? 'وجبة' : meal.name_ar || meal.name_en || 'وجبة';
        return `${name} × ${i.quantity}`;
      })
      .join('، ');
  }

  canCancel(order: Order): boolean {
    return order.status === 'pending' || order.status === 'accepted';
  }

  async cancelOrder(order: Order): Promise<void> {
    if (!(await this.confirm.ask({ message: 'هل تريد إلغاء هذا الطلب؟', confirmText: 'إلغاء الطلب', danger: true }))) return;
    this.busyOrderId.set(order._id);
    this.ordersApi
      .cancel(order._id)
      .pipe(finalize(() => this.busyOrderId.set(null)))
      .subscribe({
        next: () => {
          this.notify.success('تم إلغاء الطلب');
          this.loadOrders();
        },
        error: err => this.notify.error(err),
      });
  }

  async confirmDelivery(order: Order): Promise<void> {
    if (!(await this.confirm.ask({ message: 'هل وصلت الوجبات إلى مستحقيها؟', confirmText: 'نعم، تم التوزيع' }))) return;
    this.busyOrderId.set(order._id);
    this.ordersApi
      .confirmDelivery(order._id)
      .pipe(finalize(() => this.busyOrderId.set(null)))
      .subscribe({
        next: () => {
          this.notify.success('جزاك الله خيراً! تم تأكيد التوزيع');
          this.loadOrders();
          this.loadOrderStats();
        },
        error: err => this.notify.error(err),
      });
  }

  // ── registered meetups ────────────────────────────────────────────────
  loadRegistered(): void {
    const id = this.session.userId();
    if (!id) return;
    this.registeredLoading.set(true);
    this.meetupsApi
      .registeredBy(id, { per_page: 100 })
      .pipe(finalize(() => this.registeredLoading.set(false)))
      .subscribe({
        next: res => this.registered.set(res.items),
        error: err => this.notify.error(err),
      });
  }

  async unregister(meetup: Meetup): Promise<void> {
    const userId = this.session.userId();
    if (!userId) return;
    const reason = await this.confirm.prompt({
      title: 'إلغاء التسجيل',
      message: `هل تريد إلغاء تسجيلك في "${meetup.title_ar || meetup.title_en}"؟`,
      label: 'سبب الانسحاب (اختياري) — يساعد المنظمين على التحسين',
      confirmText: 'إلغاء التسجيل',
      danger: true,
    });
    if (reason === null) return;
    this.meetupsApi.unregister(userId, meetup._id, reason || undefined).subscribe({
      next: () => {
        this.notify.success('تم إلغاء تسجيلك');
        this.auth.loadProfile().subscribe();
        this.loadRegistered();
      },
      error: err => this.notify.error(err),
    });
  }

  meetupPlace(m: Meetup): string {
    return [m.location_ar || m.location_en, m.city_ar || m.city_en].filter(Boolean).join(' - ');
  }

  // ── organizer ─────────────────────────────────────────────────────────
  loadHosted(page = 1): void {
    this.hostedLoading.set(true);
    this.meetupsApi
      .mine({ page, per_page: 10 })
      .pipe(finalize(() => this.hostedLoading.set(false)))
      .subscribe({
        next: res => {
          this.hosted.set(res.items);
          this.hostedPagination.set(res.pagination);
        },
        error: err => this.notify.error(err),
      });
  }

  isPast(m: Meetup): boolean {
    return new Date(m.date) < new Date();
  }

  async deleteMeetup(m: Meetup): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'حذف التجمع',
      message: `سيتم حذف "${m.title_ar || m.title_en}" نهائياً وإلغاء تسجيل جميع المتطوعين. هل أنت متأكد؟`,
      confirmText: 'حذف',
      danger: true,
    });
    if (!ok) return;
    this.meetupsApi.remove(m._id).subscribe({
      next: () => {
        this.notify.success('تم حذف التجمع');
        this.loadHosted();
      },
      error: err => this.notify.error(err),
    });
  }

  // ── blogs ─────────────────────────────────────────────────────────────
  loadBlogs(page = 1): void {
    this.blogsLoading.set(true);
    this.blogsApi
      .mine({ page, per_page: 10 })
      .pipe(finalize(() => this.blogsLoading.set(false)))
      .subscribe({
        next: res => {
          this.blogs.set(res.items);
          this.blogsPagination.set(res.pagination);
        },
        error: err => this.notify.error(err),
      });
  }

  async deleteBlog(b: Blog): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'حذف المقال',
      message: `هل تريد حذف "${b.title_ar || b.title_en}"؟`,
      confirmText: 'حذف',
      danger: true,
    });
    if (!ok) return;
    this.blogsApi.remove(b._id).subscribe({
      next: () => {
        this.notify.success('تم حذف المقال');
        this.loadBlogs();
      },
      error: err => this.notify.error(err),
    });
  }

  // ── edit profile ──────────────────────────────────────────────────────
  openEdit(): void {
    const u = this.user();
    if (!u) return;
    this.editForm.reset({
      name: u.name ?? '',
      phone_number: u.phone_number ?? '',
      address: u.address ?? '',
      passwords: { password: '', confirm: '' },
    });
    this.pictureFile = null;
    this.picturePreview.set(null);
    this.idFiles.set([]);
    this.editOpen.set(true);
  }

  onPicture(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.notify.error('يرجى اختيار صورة');
      return;
    }
    this.pictureFile = file;
    const reader = new FileReader();
    reader.onload = () => this.picturePreview.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  onIdDocs(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    const valid = files.filter(f => f.type.startsWith('image/') || f.type === 'application/pdf');
    if (valid.length !== files.length) this.notify.error('يُسمح بالصور أو ملفات PDF فقط');
    if (valid.length > 2) this.notify.error('يمكنك رفع ملفين كحد أقصى');
    this.idFiles.set(valid.slice(0, 2));
  }

  useMyLocation(): void {
    if (!navigator.geolocation) {
      this.notify.error('المتصفح لا يدعم تحديد الموقع');
      return;
    }
    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        this.auth
          .setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude })
          .pipe(finalize(() => this.locating.set(false)))
          .subscribe({
            next: () => {
              this.notify.success('تم حفظ موقعك');
              this.auth.loadProfile().subscribe();
            },
            error: err => this.notify.error(err),
          });
      },
      () => {
        this.locating.set(false);
        this.notify.error('تعذر تحديد موقعك، تأكد من السماح بالوصول للموقع');
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  saveProfile(): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }
    const v = this.editForm.getRawValue();
    const u = this.user();
    const fields: { name?: string; phone_number?: string; address?: string; password?: string } = {};
    if (v.name.trim() && v.name.trim() !== u?.name) fields.name = v.name.trim();
    if (v.phone_number.trim() && v.phone_number.trim() !== (u?.phone_number ?? '')) fields.phone_number = v.phone_number.trim();
    if (v.address.trim() !== (u?.address ?? '')) fields.address = v.address.trim();
    if (u?.provider === 'local' && v.passwords.password) fields.password = v.passwords.password;

    if (!Object.keys(fields).length && !this.pictureFile && !this.idFiles().length) {
      this.editOpen.set(false);
      return;
    }

    this.saving.set(true);
    this.auth
      .updateProfile(fields, { profilePicture: this.pictureFile, ID_document: this.idFiles() })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.notify.success('تم تحديث بياناتك');
          this.editOpen.set(false);
        },
        error: err => this.notify.error(err),
      });
  }
}
