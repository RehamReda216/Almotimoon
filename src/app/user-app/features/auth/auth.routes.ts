import { Routes } from '@angular/router';
import { guestGuard } from '../../../libs/guards/auth.guards';
import { LoginComponent } from './components/login/login.component';

const T = (title: string) => `${title} | المطعمون`;

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', title: T('تسجيل الدخول'), canActivate: [guestGuard], component: LoginComponent },
  { path: 'register', title: T('إنشاء حساب'), canActivate: [guestGuard], loadComponent: () => import('./components/register/register.component').then(m => m.RegisterComponent) },
  { path: 'verify', title: T('التحقق من البريد الإلكتروني'), canActivate: [guestGuard], data: { verify: true }, loadComponent: () => import('./components/register/register.component').then(m => m.RegisterComponent) },
  { path: 'forgot-password', title: T('نسيت كلمة المرور'), canActivate: [guestGuard], loadComponent: () => import('./components/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent) },
  { path: 'reset-password', title: T('إعادة تعيين كلمة المرور'), loadComponent: () => import('./components/reset-password/reset-password.component').then(m => m.ResetPasswordComponent) },
  { path: 'oauth-callback', title: T('تسجيل الدخول'), loadComponent: () => import('./components/oauth-callback/oauth-callback.component').then(m => m.OauthCallbackComponent) },
  { path: 'kitchen/login', title: T('دخول المطابخ'), canActivate: [guestGuard], loadComponent: () => import('./components/kitchen-login/kitchen-login.component').then(m => m.KitchenLoginComponent) },
  { path: 'kitchen/register', title: T('تسجيل مطبخ أو مطعم'), canActivate: [guestGuard], loadComponent: () => import('./components/kitchen-register/kitchen-register.component').then(m => m.KitchenRegisterComponent) },
];
