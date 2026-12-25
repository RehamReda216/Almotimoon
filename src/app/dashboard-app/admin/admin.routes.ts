import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './admin-layout/admin-layout.component';

const T = (title: string) => `${title} | إدارة المطعمون`;

export const routes: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    children: [
      { path: '', title: T('الرئيسية'), loadComponent: () => import('./pages/home/admin-home.component').then(m => m.AdminHomeComponent) },
      { path: 'meetups', title: T('التجمعات'), loadComponent: () => import('./pages/meetups/admin-meetups.component').then(m => m.AdminMeetupsComponent) },
      { path: 'volunteers', title: T('المتطوعون'), loadComponent: () => import('./pages/volunteers/admin-volunteers.component').then(m => m.AdminVolunteersComponent) },
      { path: 'organizers', title: T('منظمو التجمعات'), loadComponent: () => import('./pages/organizers/admin-organizers.component').then(m => m.AdminOrganizersComponent) },
      { path: 'blogs', title: T('المدونة'), loadComponent: () => import('./pages/blogs/admin-blogs.component').then(m => m.AdminBlogsComponent) },
      { path: 'profile', title: T('الملف الشخصي'), loadComponent: () => import('./pages/profile/admin-profile.component').then(m => m.AdminProfileComponent) },
      // pages without frames (in the "المزيد" menu)
      { path: 'users', title: T('المستخدمون'), loadComponent: () => import('./pages/users/admin-users.component').then(m => m.AdminUsersComponent) },
      { path: 'kitchens', title: T('المطابخ'), loadComponent: () => import('./pages/kitchens/admin-kitchens.component').then(m => m.AdminKitchensComponent) },
      { path: 'orders', title: T('الطلبات'), loadComponent: () => import('./pages/orders/admin-orders.component').then(m => m.AdminOrdersComponent) },
      { path: 'feedbacks', title: T('أسباب الانسحاب'), loadComponent: () => import('./pages/feedbacks/admin-feedbacks.component').then(m => m.AdminFeedbacksComponent) },
      { path: 'settings', title: T('الإعدادات'), loadComponent: () => import('./pages/settings/admin-settings.component').then(m => m.AdminSettingsComponent) },
    ],
  },
];
