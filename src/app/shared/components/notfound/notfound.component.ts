import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-notfound',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="flex flex-col items-center justify-center gap-6 py-24 text-center px-4">
      <p class="text-8xl font-black text-primary-300">٤٠٤</p>
      <h1 class="text-3xl font-bold text-primary-800">الصفحة غير موجودة</h1>
      <p class="text-primary-600">ربما تم نقل الصفحة أو أن الرابط غير صحيح.</p>
      <a routerLink="/home" class="px-8 py-3 rounded-xl bg-primary-800 text-white font-bold">العودة للرئيسية</a>
    </section>`,
})
export class NotfoundComponent {}
