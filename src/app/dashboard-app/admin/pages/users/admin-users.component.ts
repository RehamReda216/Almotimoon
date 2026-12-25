import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import {
  AdminService, ArDatePipe, BadgeComponent, ConfirmService, EmptyStateComponent, LoaderComponent, MediaPipe,
  ModalComponent, NotifyService, PageHeaderComponent, Pagination, PaginationComponent, ROLE_LABELS, ROLES, Role,
  SessionService, TRUST_MARKS_TO_VERIFY, User,
} from '../../../../libs';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [FormsModule, LoaderComponent, EmptyStateComponent, PaginationComponent, ModalComponent, PageHeaderComponent, BadgeComponent, ArDatePipe, MediaPipe],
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
    this.admin.users({ page, per_page: 15, q: this.q, role: this.role }).subscribe({
      next: res => { this.users.set(res.items); this.pagination.set(res.pagination); this.loading.set(false); },
      error: err => { this.notify.error(err); this.loading.set(false); },
    });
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
