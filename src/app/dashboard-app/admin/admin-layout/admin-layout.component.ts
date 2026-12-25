import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AdminService, AuthService, SessionService } from '../../../libs';
import { DashboardNavItem, DashboardShellComponent } from '../../shared/dashboard-shell.component';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, DashboardShellComponent],
  template: `
    <app-dashboard-shell [nav]="nav()" [userName]="session.user()?.name ?? ''" areaLabel="لوحة الإدارة" (logout)="auth.logout()">
      <router-outlet />
    </app-dashboard-shell>
  `,
})
export class AdminLayoutComponent implements OnInit {
  session = inject(SessionService);
  auth = inject(AuthService);
  private admin = inject(AdminService);
  private pending = signal<number | null>(null);

  nav = computed<DashboardNavItem[]>(() => [
    { label: 'نظرة عامة', icon: 'fa-gauge', link: '/admin', exact: true },
    { label: 'المستخدمون', icon: 'fa-users', link: '/admin/users' },
    { label: 'المطابخ', icon: 'fa-store', link: '/admin/kitchens', badge: this.pending() },
    { label: 'التجمعات', icon: 'fa-people-group', link: '/admin/meetups' },
    { label: 'المدونة', icon: 'fa-newspaper', link: '/admin/blogs' },
    { label: 'الطلبات', icon: 'fa-bag-shopping', link: '/admin/orders' },
    { label: 'أسباب الانسحاب', icon: 'fa-comment-dots', link: '/admin/feedbacks' },
    { label: 'إعدادات الصفحة الرئيسية', icon: 'fa-sliders', link: '/admin/settings' },
  ]);

  constructor() {
    // refresh the pending-kitchens badge on navigation (e.g. after approving)
    inject(Router).events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.loadPending());
  }

  ngOnInit(): void {
    this.loadPending();
  }

  private loadPending(): void {
    this.admin.kitchens({ status: 'pending', per_page: 1 }).subscribe({
      next: res => this.pending.set(res.pagination?.total ?? res.items.length),
      error: () => undefined,
    });
  }
}
