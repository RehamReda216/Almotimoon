import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './admin-layout/admin-layout.component';

const T = (title: string) => `${title} | إدارة المطعمون`;

export const routes: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    children: [
      { path: '', title: T('نظرة عامة'), loadComponent: () => import('./pages/overview/admin-overview.component').then(m => m.AdminOverviewComponent) },
      { path: 'users', title: T('المستخدمون'), loadComponent: () => import('./pages/users/admin-users.component').then(m => m.AdminUsersComponent) },
      { path: 'kitchens', title: T('المطابخ'), loadComponent: () => import('./pages/kitchens/admin-kitchens.component').then(m => m.AdminKitchensComponent) },
      { path: 'meetups', title: T('التجمعات'), loadComponent: () => import('./pages/meetups/admin-meetups.component').then(m => m.AdminMeetupsComponent) },
      { path: 'blogs', title: T('المدونة'), loadComponent: () => import('./pages/blogs/admin-blogs.component').then(m => m.AdminBlogsComponent) },
      { path: 'orders', title: T('الطلبات'), loadComponent: () => import('./pages/orders/admin-orders.component').then(m => m.AdminOrdersComponent) },
      { path: 'feedbacks', title: T('أسباب الانسحاب'), loadComponent: () => import('./pages/feedbacks/admin-feedbacks.component').then(m => m.AdminFeedbacksComponent) },
      { path: 'settings', title: T('الإعدادات'), loadComponent: () => import('./pages/settings/admin-settings.component').then(m => m.AdminSettingsComponent) },
    ],
  },
];
