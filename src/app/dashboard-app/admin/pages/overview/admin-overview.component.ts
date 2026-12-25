import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  AdminService, AdminStats, ArNumberPipe, EmptyStateComponent, LoaderComponent, ORDER_STATUS_LABELS,
  OrderStatus, PageHeaderComponent, ROLE_LABELS, ROLES, AppError,
} from '../../../../libs';

interface Bar { label: string; value: number; pct: number; }

@Component({
  selector: 'app-admin-overview',
  standalone: true,
  imports: [RouterLink, LoaderComponent, EmptyStateComponent, PageHeaderComponent, ArNumberPipe],
  templateUrl: './admin-overview.component.html',
})
export class AdminOverviewComponent implements OnInit {
  private admin = inject(AdminService);
  stats = signal<AdminStats | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);

  orderBars = computed<Bar[]>(() => {
    const s = this.stats();
    if (!s) return [];
    const statuses = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];
    return this.bars(statuses.map(st => ({ label: ORDER_STATUS_LABELS[st], value: s.orders.byStatus[st] ?? 0 })));
  });

  roleBars = computed<Bar[]>(() => {
    const s = this.stats();
    if (!s) return [];
    return this.bars(ROLES.map(r => ({ label: ROLE_LABELS[r], value: s.users.byRole[r] ?? 0 })));
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.admin.stats().subscribe({
      next: s => { this.stats.set(s); this.loading.set(false); },
      error: (e: AppError) => { this.error.set(e.message); this.loading.set(false); },
    });
  }

  private bars(rows: { label: string; value: number }[]): Bar[] {
    const max = Math.max(1, ...rows.map(r => r.value));
    return rows.map(r => ({ ...r, pct: Math.round((r.value / max) * 100) }));
  }
}
