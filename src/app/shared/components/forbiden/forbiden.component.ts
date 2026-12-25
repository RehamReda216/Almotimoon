import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbiden',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="flex flex-col items-center justify-center gap-6 py-24 text-center px-4">
      <i class="fas fa-lock text-7xl text-primary-300"></i>
      <h1 class="text-3xl font-bold text-primary-800">غير مسموح بالوصول</h1>
      <p class="text-primary-600">ليست لديك صلاحية لفتح هذه الصفحة.</p>
      <a routerLink="/home" class="px-8 py-3 rounded-xl bg-primary-800 text-white font-bold">العودة للرئيسية</a>
    </section>`,
})
export class ForbidenComponent {}
