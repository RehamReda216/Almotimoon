import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AdminService, AuthService, SessionService } from '../../../libs';
import { DashNavItem, DashShellComponent } from '../../shared/dash-shell.component';
import { pictureUrl } from '../../shared/dash-utils';
import { AdminBellComponent, AdminGlobalSearchComponent } from './admin-header-widgets.component';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, DashShellComponent, AdminGlobalSearchComponent, AdminBellComponent],
  template: `
    <dash-shell [nav]="nav" [more]="more()" [userName]="session.user()?.name ?? ''" [userEmail]="session.user()?.email ?? ''"
      [userImage]="avatar()" profileLink="/admin/profile" homeLink="/admin" areaLabel="لوحة الإدارة" (logout)="auth.logout()">
      <admin-global-search shellSearch class="hidden md:block" />
      <admin-bell shellBell />
      <admin-global-search shellMobileSearch class="mb-3 md:hidden" [compact]="true" />
      <router-outlet />
    </dash-shell>
  `,
})
export class AdminLayoutComponent implements OnInit {
  session = inject(SessionService);
  auth = inject(AuthService);
  private admin = inject(AdminService);
  private pendingKitchens = signal<number | null>(null);

  readonly nav: DashNavItem[] = [
    { label: 'الرئيسية', icon: 'home', link: '/admin', exact: true },
    { label: 'التجمعات', icon: 'smile', link: '/admin/meetups' },
    { label: 'متطوعين', icon: 'user', link: '/admin/volunteers' },
    { label: 'منظمين تجمعات', icon: 'users', link: '/admin/organizers' },
    { label: 'المدونة', icon: 'pen', link: '/admin/blogs' },
  ];

  more = computed<DashNavItem[]>(() => [
    { label: 'المطابخ', link: '/admin/kitchens', badge: this.pendingKitchens() },
    { label: 'الطلبات', link: '/admin/orders' },
    { label: 'أسباب الانسحاب', link: '/admin/feedbacks' },
    { label: 'المستخدمون والصلاحيات', link: '/admin/users' },
    { label: 'إعدادات الصفحة الرئيسية', link: '/admin/settings' },
  ]);

  avatar = computed(() => pictureUrl(this.session.user()?.profilePicture));

  constructor() {
    // refresh the pending-kitchens badge on navigation (e.g. after approving)
    inject(Router).events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.loadPending());
  }

  ngOnInit(): void {
    if (!this.session.user()) this.auth.loadProfile().subscribe({ error: () => undefined });
  }

  private loadPending(): void {
    this.admin.kitchens({ status: 'pending', per_page: 1 }).subscribe({
      next: res => this.pendingKitchens.set(res.pagination?.total ?? res.items.length),
      error: () => undefined,
    });
  }
}
