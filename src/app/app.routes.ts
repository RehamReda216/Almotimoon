import { Routes } from '@angular/router';
import { kitchenGuard, roleGuard } from './libs/guards/auth.guards';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('./user-app/features/auth/auth.routes').then(m => m.routes),
  },
  {
    path: 'admin',
    canActivate: [roleGuard('admin')],
    loadChildren: () => import('./dashboard-app/admin/admin.routes').then(m => m.routes),
  },
  {
    path: 'kitchen',
    canActivate: [kitchenGuard],
    loadChildren: () => import('./dashboard-app/kitchen/kitchen.routes').then(m => m.routes),
  },
  // living style guide (figma-exports/FOUNDATION.md)
  {
    path: 'design-system',
    title: 'نظام التصميم | المطعمون',
    loadComponent: () => import('./design-system/design-system.component').then(m => m.DesignSystemComponent),
  },
  // legacy links
  { path: 'login', redirectTo: 'auth/login', pathMatch: 'full' },
  { path: 'register', redirectTo: 'auth/register', pathMatch: 'full' },
  { path: 'registration', redirectTo: 'auth/register', pathMatch: 'full' },
  { path: 'oauth-callback', redirectTo: 'auth/oauth-callback', pathMatch: 'full' },
  {
    path: '',
    loadChildren: () => import('./user-app/features/user-layout/user-layout-routes').then(m => m.routes),
  },
];
