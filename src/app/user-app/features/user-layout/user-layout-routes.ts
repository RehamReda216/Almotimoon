import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { roleGuard, userGuard } from '../../../libs/guards/auth.guards';
import { HomeComponent } from '../home/pages/home.component';
import { UserLayoutComponent } from './pages/user-layout/user-layout.component';
import { volunteerProfileGuard } from '../profile/profile.utils';

const T = (title: string) => `${title} | المطعمون`;

export const routes: Routes = [
  {
    path: '',
    component: UserLayoutComponent,
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', component: HomeComponent, data: { showVerse: true }, title: 'المطعمون: شارك في إطعام الطعام للمحتاجين بكرامة' },

      // ── Meals & kitchens ────────────────────────────────────────────────
      { path: 'meals', data: { showVerse: true }, title: T('الوجبات'), loadComponent: () => import('../meals/pages/meals.component').then(m => m.MealsPageComponent) },
      { path: 'meals/:id', title: T('تفاصيل الوجبة'), loadComponent: () => import('../meals/pages/meal-details/meal-details.component').then(m => m.MealDetailsComponent) },
      { path: 'kitchens', title: T('المطابخ'), loadComponent: () => import('../kitchens/pages/kitchens-list/kitchens-list.component').then(m => m.KitchensListComponent) },
      { path: 'kitchens/:id', title: T('المطبخ'), loadComponent: () => import('../kitchens/pages/kitchen-details/kitchen-details.component').then(m => m.KitchenDetailsComponent) },

      // ── Meetups ─────────────────────────────────────────────────────────
      { path: 'meetups', data: { showVerse: true }, title: T('التجمعات'), loadComponent: () => import('../meetups/pages/meetups.component').then(m => m.MeetupsPageComponent) },
      { path: 'meetups/:id', title: T('تفاصيل التجمع'), loadComponent: () => import('../meetups/pages/meetup-details/meetup-details.component').then(m => m.MeetupDetailsComponent) },

      // ── Blog ────────────────────────────────────────────────────────────
      { path: 'blogs', data: { showVerse: true }, title: T('المدونة'), loadComponent: () => import('../blogs/blogs/blogs.component').then(m => m.BlogsComponent) },
      { path: 'blogs/:id', title: T('المدونة'), loadComponent: () => import('../blogs/blog-details/blog-details.component').then(m => m.BlogDetailsComponent) },
      { path: 'privacy', title: T('سياسة الخصوصية'), loadComponent: () => import('../legal/privacy.component').then(m => m.PrivacyComponent) },

      // ── Signed-in users ─────────────────────────────────────────────────
      { path: 'profile', title: T('حسابي'), pathMatch: 'full', canActivate: [userGuard, volunteerProfileGuard], loadComponent: () => import('../profile/pages/profile.component').then(m => m.ProfileComponent) },
      { path: 'profile/edit', title: T('تعديل الملف الشخصي'), canActivate: [userGuard], loadComponent: () => import('../profile/profile-edit/profile-edit.component').then(m => m.ProfileEditComponent) },
      { path: 'orders/:id', title: T('تفاصيل الطلب'), canActivate: [userGuard], loadComponent: () => import('../orders/order-details/order-details.component').then(m => m.OrderDetailsComponent) },

      // campaign owners (and admins): organizer workspace
      { path: 'organizer', title: T('مساحة المنظم'), canActivate: [roleGuard('campaignOwner', 'admin')], loadComponent: () => import('../organizer/pages/organizer-workspace.component') },
      { path: 'organizer/volunteers', title: T('إدارة المتطوعين'), canActivate: [roleGuard('campaignOwner', 'admin')], loadComponent: () => import('../organizer/pages/organizer-volunteers.component') },
      // old organizer pages → the workspace (create/edit/attendance are dialogs now)
      { path: 'organizer/meetups/new', redirectTo: '/organizer', pathMatch: 'full' },
      { path: 'organizer/meetups/:id/edit', pathMatch: 'full', redirectTo: ({ params }) => inject(Router).createUrlTree(['/organizer'], { queryParams: { edit: params['id'] } }) },
      { path: 'organizer/meetups/:id/attendees', pathMatch: 'full', redirectTo: ({ params }) => inject(Router).createUrlTree(['/organizer'], { queryParams: { volunteers: params['id'] } }) },

      // content creators (and admins): write blog posts
      { path: 'studio/blogs/new', title: T('مقال جديد'), canActivate: [roleGuard('contentCreator', 'admin')], loadComponent: () => import('../studio/blog-form/blog-form.component').then(m => m.BlogFormComponent) },
      { path: 'studio/blogs/:id/edit', title: T('تعديل المقال'), canActivate: [roleGuard('contentCreator', 'admin')], loadComponent: () => import('../studio/blog-form/blog-form.component').then(m => m.BlogFormComponent) },

      { path: 'forbidden', title: T('غير مسموح'), loadComponent: () => import('../../../shared/components/forbiden/forbiden.component').then(m => m.ForbidenComponent) },
      { path: '**', title: T('الصفحة غير موجودة'), loadComponent: () => import('../../../shared/components/notfound/notfound.component').then(m => m.NotfoundComponent) },
    ],
  },
];
