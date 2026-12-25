import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import {
  APPROVAL_LABELS, AdminService, ApprovalStatus, ConfirmService, Kitchen, MediaPipe, NotifyService, Pagination,
} from '../../../../libs';
import { ButtonComponent } from '../../../../libs/ui/design/buttons/button.component';
import { DialogComponent } from '../../../../libs/ui/design/dialog/dialog.component';
import { DsEmptyStateComponent, DsPaginationComponent } from '../../../../libs/ui/design/display/display.components';
import { IconComponent } from '../../../../libs/ui/design/icons/icon.component';
import { ArDateFmtPipe, CountPipe, gregorianDate } from '../../../../libs/utils/arabic-dates';
import {
  DASH_CARD, DashBadgeComponent, DashErrorComponent, DashExportMenuComponent, DashFilterPillsComponent, DashPageHeadComponent,
  DashPill, DashSearchComponent, DashSkeletonComponent,
} from '../../../shared/dash-ui.components';
import { exportRows } from '../../../shared/dash-utils';
import { APPROVAL_TONES } from '../../../kitchen/kitchen-ui';

type Tab = ApprovalStatus | '';

@Component({
  selector: 'app-admin-kitchens',
  standalone: true,
  imports: [MediaPipe, ArDateFmtPipe, CountPipe, ButtonComponent, DialogComponent, DsEmptyStateComponent, DsPaginationComponent, IconComponent,
    DashBadgeComponent, DashErrorComponent, DashExportMenuComponent, DashFilterPillsComponent, DashPageHeadComponent, DashSearchComponent, DashSkeletonComponent],
  templateUrl: './admin-kitchens.component.html',
})
export class AdminKitchensComponent implements OnInit, OnDestroy {
  private admin = inject(AdminService);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);

  readonly tabs: { value: Tab; label: string }[] = [
    { value: 'pending', label: 'قيد المراجعة' },
    { value: 'approved', label: 'مفعّل' },
    { value: 'rejected', label: 'مرفوض' },
    { value: '', label: 'الكل' },
  ];
  readonly approvalLabels = APPROVAL_LABELS;
  readonly approvalTones = APPROVAL_TONES;
  readonly card = DASH_CARD;
  readonly pills: DashPill[] = this.tabs.map(t => ({ value: t.value, label: t.label }));
  error = signal(false);

  tab = signal<Tab>('pending');
  kitchens = signal<Kitchen[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);
  busyId = signal<string | null>(null);
  details = signal<Kitchen | null>(null);
  page = 1;
  q = '';

  private search$ = new Subject<string>();
  private sub = this.search$.pipe(debounceTime(400), distinctUntilChanged()).subscribe(q => {
    this.q = q;
    this.load(1);
  });

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  setTab(tab: Tab): void {
    this.tab.set(tab);
    this.load(1);
  }

  onSearch(value: string): void {
    this.search$.next(value.trim());
  }

  load(page = this.page): void {
    this.page = page;
    this.loading.set(true);
    this.error.set(false);
    this.admin.kitchens({ page, per_page: 10, status: this.tab(), q: this.q }).subscribe({
      next: res => { this.kitchens.set(res.items); this.pagination.set(res.pagination); this.loading.set(false); },
      error: err => { this.notify.error(err); this.error.set(true); this.loading.set(false); },
    });
  }

  export(kind: 'excel' | 'pdf'): void {
    exportRows(kind, 'المطابخ', 'kitchens', this.kitchens(), [
      { header: 'الاسم', value: k => k.name_ar || k.name_en },
      { header: 'الاسم بالإنجليزية', value: k => k.name_en },
      { header: 'البريد', value: k => k.email },
      { header: 'الهاتف', value: k => k.phone_number },
      { header: 'المسؤول', value: k => k.manager_name },
      { header: 'المدينة', value: k => k.location?.city },
      { header: 'الحالة', value: k => (k.approval_status ? APPROVAL_LABELS[k.approval_status] : '') + (k.is_active === false ? ' (موقوف)' : '') },
      { header: 'عدد الطلبات', value: k => k.total_orders ?? 0 },
      { header: 'تاريخ التسجيل', value: k => gregorianDate(k.createdAt) },
    ]);
  }

  private replace(k: Kitchen): void {
    // drop it from a filtered tab when its status no longer matches
    const tab = this.tab();
    if (tab && k.approval_status !== tab) {
      this.kitchens.update(list => list.filter(x => x._id !== k._id));
    } else {
      this.kitchens.update(list => list.map(x => (x._id === k._id ? k : x)));
    }
    if (this.details()?._id === k._id) this.details.set(k);
  }

  async approve(k: Kitchen): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'تفعيل المطبخ',
      message: `تفعيل "${k.name_ar || k.name_en}"؟ ستظهر وجباته للمتطوعين ويمكنه استقبال الطلبات.`,
      confirmText: 'تفعيل',
    });
    if (!ok) return;
    this.run(k, this.admin.setKitchenApproval(k._id, 'approved'), 'تم تفعيل المطبخ');
  }

  async reject(k: Kitchen): Promise<void> {
    const reason = await this.confirm.prompt({
      title: 'رفض المطبخ',
      message: `رفض طلب "${k.name_ar || k.name_en}"؟ سيتم إرسال السبب لصاحب المطبخ.`,
      label: 'سبب الرفض',
      required: true,
      confirmText: 'رفض',
      danger: true,
    });
    if (!reason) return;
    this.run(k, this.admin.setKitchenApproval(k._id, 'rejected', reason), 'تم رفض الطلب');
  }

  async toggleActive(k: Kitchen): Promise<void> {
    const activate = !k.is_active;
    const ok = await this.confirm.ask({
      message: activate
        ? `إعادة تنشيط حساب "${k.name_ar || k.name_en}"؟`
        : `إيقاف حساب "${k.name_ar || k.name_en}"؟ سيتم تسجيل خروجه ولن تظهر وجباته.`,
      confirmText: activate ? 'تنشيط' : 'إيقاف',
      danger: !activate,
    });
    if (!ok) return;
    this.run(k, this.admin.setKitchenActive(k._id, activate), activate ? 'تم تنشيط الحساب' : 'تم إيقاف الحساب');
  }

  openDetails(k: Kitchen): void {
    this.details.set(k);
    this.admin.kitchen(k._id).subscribe({ next: full => this.details.set(full), error: err => this.notify.error(err) });
  }

  private run(k: Kitchen, req: ReturnType<AdminService['setKitchenActive']>, success: string): void {
    this.busyId.set(k._id);
    req.subscribe({
      next: updated => { this.replace(updated); this.notify.success(success); this.busyId.set(null); },
      error: err => { this.notify.error(err); this.busyId.set(null); },
    });
  }
}
