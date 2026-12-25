import { Component, input, output, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { inject } from '@angular/core';
import { filter } from 'rxjs';

export interface DashboardNavItem {
  label: string;
  icon: string;
  link: string;
  exact?: boolean;
  badge?: number | null;
}

/**
 * Responsive dashboard frame shared by the admin and kitchen areas.
 * Right-hand sidebar (RTL) on desktop, overlay drawer on mobile.
 * Projected content is rendered in the main area (put <router-outlet /> there).
 */
@Component({
  selector: 'app-dashboard-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <div class="min-h-screen bg-secondary-50 font-tajawal flex" dir="rtl">
      <!-- mobile overlay -->
      @if (open()) {
        <div class="fixed inset-0 bg-black/40 z-40 lg:hidden" (click)="open.set(false)"></div>
      }

      <aside
        class="fixed lg:sticky top-0 right-0 z-50 h-screen w-72 shrink-0 bg-main-dark text-white flex flex-col transition-transform duration-300 lg:translate-x-0"
        [class.translate-x-full]="!open()"
        [class.translate-x-0]="open()"
      >
        <div class="flex items-center justify-between px-6 py-6 border-b border-white/10">
          <a routerLink="/home" class="flex items-center gap-3">
            <img src="assets/img/icons/Heart logo.png" alt="" class="h-8" />
            <span class="text-3xl font-bold">مُطعِمُون</span>
          </a>
          <button type="button" class="lg:hidden text-xl" (click)="open.set(false)" aria-label="إغلاق القائمة">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <p class="px-6 pt-4 text-xs text-white/60">{{ areaLabel() }}</p>

        <nav class="flex-1 overflow-y-auto px-3 py-3 space-y-1" aria-label="قائمة لوحة التحكم">
          @for (item of nav(); track item.link) {
            <a
              [routerLink]="item.link"
              routerLinkActive="!bg-white/15 font-bold"
              [routerLinkActiveOptions]="{ exact: !!item.exact }"
              class="flex items-center gap-3 rounded-xl px-4 py-3 text-white/90 hover:bg-white/10 transition"
            >
              <i class="fas {{ item.icon }} w-5 text-center"></i>
              <span class="flex-1">{{ item.label }}</span>
              @if (item.badge) {
                <span class="min-w-6 text-center rounded-full bg-secondary-400 text-primary-900 text-xs font-bold px-2 py-0.5">{{ item.badge }}</span>
              }
            </a>
          }
        </nav>

        <div class="border-t border-white/10 p-3 space-y-1">
          <a routerLink="/home" class="flex items-center gap-3 rounded-xl px-4 py-3 text-white/90 hover:bg-white/10">
            <i class="fas fa-globe w-5 text-center"></i> العودة للموقع
          </a>
          <button type="button" (click)="logout.emit()" class="w-full flex items-center gap-3 rounded-xl px-4 py-3 text-red-200 hover:bg-white/10 text-right">
            <i class="fas fa-right-from-bracket w-5 text-center"></i> تسجيل الخروج
          </button>
        </div>
      </aside>

      <div class="flex-1 min-w-0 flex flex-col">
        <header class="sticky top-0 z-30 bg-secondary-50/95 backdrop-blur border-b border-secondary-200 px-4 md:px-8 py-3 flex items-center gap-3">
          <button type="button" class="lg:hidden text-2xl text-primary-800" (click)="open.set(true)" aria-label="فتح القائمة">
            <i class="fas fa-bars"></i>
          </button>
          <div class="flex-1"></div>
          <div class="flex items-center gap-2 text-primary-800">
            <i class="fas fa-circle-user text-2xl text-primary-600"></i>
            <span class="font-bold truncate max-w-[14rem]">{{ userName() }}</span>
          </div>
        </header>
        <main class="flex-1 p-4 md:p-8">
          <ng-content />
        </main>
      </div>
    </div>
  `,
})
export class DashboardShellComponent {
  nav = input.required<DashboardNavItem[]>();
  userName = input<string>('');
  areaLabel = input<string>('');
  logout = output<void>();
  open = signal(false);

  constructor() {
    inject(Router).events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.open.set(false));
  }
}
