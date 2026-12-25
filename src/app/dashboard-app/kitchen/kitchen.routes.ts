import { Routes } from '@angular/router';
import { KitchenLayoutComponent } from './kitchen-layout/kitchen-layout.component';

const T = (title: string) => `${title} | لوحة المطبخ`;

export const routes: Routes = [
  {
    path: '',
    component: KitchenLayoutComponent,
    children: [
      { path: '', title: T('الرئيسية'), loadComponent: () => import('./pages/dashboard/kitchen-dashboard.component').then(m => m.KitchenDashboardComponent) },
      { path: 'meals', title: T('الوجبات'), loadComponent: () => import('./pages/meals/kitchen-meals.component').then(m => m.KitchenMealsComponent) },
      { path: 'orders', title: T('الطلبات'), loadComponent: () => import('./pages/orders/kitchen-orders.component').then(m => m.KitchenOrdersComponent) },
      { path: 'profile', title: T('بيانات المطبخ'), loadComponent: () => import('./pages/profile/kitchen-profile.component').then(m => m.KitchenProfileComponent) },
    ],
  },
];
