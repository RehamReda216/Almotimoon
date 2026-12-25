import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import {
  AdminService, ConfirmService, MediaPipe, NotifyService, Pagination, ROLE_LABELS, ROLES, Role,
  SessionService, TRUST_MARKS_TO_VERIFY, User,
} from '../../../../libs';
import { ButtonComponent } from '../../../../libs/ui/design/buttons/button.component';
import { DialogComponent } from '../../../../libs/ui/design/dialog/dialog.component';
import { DsEmptyStateComponent, DsPaginationComponent } from '../../../../libs/ui/design/display/display.components';
import { IconComponent } from '../../../../libs/ui/design/icons/icon.component';
import { ArDateFmtPipe, gregorianDate } from '../../../../libs/utils/arabic-dates';
import {
  DASH_CARD, DashAvatarComponent, DashErrorComponent, DashExportMenuComponent, DashFilterPillsComponent,
  DashPageHeadComponent, DashPill, DashSearchComponent,
} from '../../../shared/dash-ui.components';
import { exportRows, pictureUrl } from '../../../shared/dash-utils';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [MediaPipe, ArDateFmtPipe, ButtonComponent, DialogComponent, DsEmptyStateComponent, DsPaginationComponent, IconComponent, DashAvatarComponent,
    DashErrorComponent, DashExportMenuComponent, DashFilterPillsComponent, DashPageHeadComponent, DashSearchComponent],
  templateUrl: './admin-users.component.html',
})
export class AdminUsersComponent implements OnInit, OnDestroy {
  private admin = inject(AdminService);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);
  session = inject(SessionService);

  readonly roles = ROLES;
  readonly roleLabels = ROLE_LABELS;
  readonly trustTarget = TRUST_MARKS_TO_VERIFY;
  readonly providerLabels: Record<string, string> = { local: 'بريد إلكتروني', google: 'Google', facebook: 'Facebook' };

  readonly card = DASH_CARD;
  readonly pills: DashPill[] = [{ value: '', label: 'كل الأدوار' }, ...ROLES.map(r => ({ value: r, label: ROLE_LABELS[r] }))];
  readonly picture = pictureUrl;
  error = signal(false);
  users = signal<User[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);
  busyId = signal<string | null>(null);
  page = 1;
  q = '';
  role: Role | '' = '';

  details = signal<User | null>(null);
  detailsLoading = signal(false);

  private search$ = new Subject<string>();
  private sub = this.search$.pipe(debounceTime(400), distinctUntilChanged()).subscribe(q => {
    this.q = q;
    this.page = 1;
    this.load();
  });

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  onSearch(value: string): void {
    this.search$.next(value.trim());
  }

  onRoleFilter(): void {
    this.page = 1;
    this.load();
  }

  load(page = this.page): void {
    this.page = page;
    this.loading.set(true);
    this.error.set(false);
    this.admin.users({ page, per_page: 15, q: this.q, role: this.role }).subscribe({
      next: res => { this.users.set(res.items); this.pagination.set(res.pagination); this.loading.set(false); },
      error: err => { this.notify.error(err); this.error.set(true); this.loading.set(false); },
    });
  }

  export(kind: 'excel' | 'pdf'): void {
    exportRows(kind, 'المستخدمون والصلاحيات', 'users', this.users(), [
      { header: 'الاسم', value: u => u.name },
      { header: 'البريد', value: u => u.email },
      { header: 'الهاتف', value: u => u.phone_number },
      { header: 'الدور', value: u => ROLE_LABELS[u.role] },
      { header: 'علامات الثقة', value: u => `${u.trustMarks} / ${TRUST_MARKS_TO_VERIFY}` },
      { header: 'طريقة الدخول', value: u => this.providerLabels[u.provider] || u.provider },
      { header: 'تاريخ الانضمام', value: u => gregorianDate(u.createdAt) },
    ]);
  }

  isSelf(user: User): boolean {
    return user._id === this.session.userId();
  }

  async changeRole(user: User, select: HTMLSelectElement): Promise<void> {
    const role = select.value as Role;
    if (role === user.role) return;
    if (this.isSelf(user)) {
      this.notify.error('لا يمكنك تغيير دورك بنفسك');
      select.value = user.role;
      return;
    }
    const ok = await this.confirm.ask({
      title: 'تغيير الدور',
      message: `تغيير دور "${user.name}" من "${ROLE_LABELS[user.role]}" إلى "${ROLE_LABELS[role]}"؟`,
      confirmText: 'تغيير',
    });
    if (!ok) { select.value = user.role; return; }
    this.busyId.set(user._id);
    this.admin.setRole(user._id, role).subscribe({
      next: () => {
        this.users.update(list => list.map(u => (u._id === user._id ? { ...u, role } : u)));
        this.notify.success('تم تغيير الدور');
        this.busyId.set(null);
      },
      error: err => { select.value = user.role; this.notify.error(err); this.busyId.set(null); },
    });
  }

  async addTrust(user: User): Promise<void> {
    const ok = await this.confirm.ask({
      message: `منح "${user.name}" علامة ثقة؟ (${user.trustMarks + 1} من ${TRUST_MARKS_TO_VERIFY}) — عند الوصول إلى ${TRUST_MARKS_TO_VERIFY} يصبح متطوعاً موثّقاً.`,
      confirmText: 'منح',
    });
    if (!ok) return;
    this.busyId.set(user._id);
    this.admin.addTrustMark(user._id).subscribe({
      next: () => {
        const marks = Math.min(user.trustMarks + 1, TRUST_MARKS_TO_VERIFY);
        const role: Role = marks >= TRUST_MARKS_TO_VERIFY ? 'verified' : user.role;
        this.users.update(list => list.map(u => (u._id === user._id ? { ...u, trustMarks: marks, role } : u)));
        this.notify.success(role === 'verified' ? 'أصبح المتطوع موثّقاً' : 'تم منح علامة الثقة');
        this.busyId.set(null);
      },
      error: err => { this.notify.error(err); this.busyId.set(null); },
    });
  }

  openDetails(user: User): void {
    this.details.set(user);
    this.detailsLoading.set(true);
    this.admin.user(user._id).subscribe({
      next: u => { this.details.set(u); this.detailsLoading.set(false); },
      error: err => { this.notify.error(err); this.detailsLoading.set(false); },
    });
  }
}
