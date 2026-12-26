import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { Meetup, Registration, RegistrationUser } from '../../../../libs/models/api.models';
import { MeetupsService } from '../../../../libs/services/api/content.services';
import { DialogComponent, IconComponent, NotifyService, SkeletonComponent } from '../../../../libs/ui/design';
import { AppError } from '../../../../libs/utils/errors';
import { mediaUrl } from '../../../../libs/utils/format';

type Tab = 'pending' | 'approved';

interface Row {
  id: string;
  name: string;
  phone: string;
  governorate: string;
  points: number;
  avatar: string;
}

/**
 * "طلبات الانضمام والمتطوعون": the organizer (or an admin) approves / declines join requests of
 * a meetup that requires approval, and sees who is registered. Uses the same look as the
 * attendance sheet (org-d3); there is no Figma frame for it.
 *   <app-registrations-dialog [(open)]="regsOpen" [meetup]="m" [initialTab]="'pending'" (changed)="reload()" />
 */
@Component({
  selector: 'app-registrations-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, IconComponent, SkeletonComponent],
  template: `
    <app-dialog [(open)]="open" look="dialog" title="المتطوعون وطلبات الانضمام" panelClass="sm:!max-w-[650px]">
      <div class="flex flex-col pt-[18px]">
        @if (meetup(); as m) {
          <p class="truncate text-[12px] font-medium leading-5 text-primary-600">{{ m.title_ar || m.title_en }}</p>
        }

        <div class="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-primary-50 p-1" role="tablist" aria-label="نوع القائمة">
          @for (t of tabs; track t.value) {
            <button type="button" role="tab" [attr.aria-selected]="tab() === t.value" (click)="setTab(t.value)"
              class="flex h-10 items-center justify-center gap-2 rounded-lg text-[13px] font-bold transition"
              [class]="tab() === t.value ? 'bg-white text-primary-700 shadow-sm' : 'text-primary-600 hover:bg-white/60'">
              {{ t.label }}
              @if (t.value === 'pending' && pendingTotal()) {
                <span class="rounded-full bg-warning px-2 text-[11px] leading-5 text-white">{{ pendingTotal() }}</span>
              }
            </button>
          }
        </div>

        @if (tab() === 'pending') {
          <p class="mt-3 rounded-lg bg-primary-100 p-[11px] text-center text-[11px] leading-4 text-success">
            المتطوعون الجدد ينتظرون موافقتك. المتطوعون الموثّقون ينضمون مباشرة دون طلب.
          </p>
        }

        <div class="min-h-[160px] py-4">
          @if (loading()) {
            <div class="flex flex-col gap-3">
              @for (i of [1, 2, 3]; track i) { <app-skeleton class="h-[58px] w-full rounded-lg" /> }
            </div>
          } @else if (loadError()) {
            <div class="flex flex-col items-center gap-3 py-8 text-center">
              <p class="text-[13px] text-danger-text">{{ loadError() }}</p>
              <button type="button" class="rounded-lg border-[0.67px] border-line px-4 py-2 text-[12px] text-ink hover:bg-white" (click)="load()">إعادة المحاولة</button>
            </div>
          } @else if (!rows().length) {
            <div class="flex flex-col items-center gap-2 py-10 text-center">
              <app-icon name="users" [size]="28" class="text-primary-500" />
              <p class="text-[13px] font-medium text-ink">{{ tab() === 'pending' ? 'لا توجد طلبات انضمام معلّقة' : 'لا يوجد متطوعون مسجلون بعد' }}</p>
            </div>
          } @else {
            <ul>
              @for (r of rows(); track r.id) {
                <li class="flex min-h-[58px] flex-wrap items-center gap-2.5 border-t-[0.67px] border-line py-3 last:border-b-[0.67px]">
                  @if (r.avatar) {
                    <img [src]="r.avatar" [alt]="r.name" class="h-[34px] w-[34px] shrink-0 rounded-full object-cover" />
                  } @else {
                    <span class="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-[#E1EEE7] text-[11px] text-success" aria-hidden="true">{{ r.name.charAt(0) }}</span>
                  }
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-[12px] font-bold leading-5 text-[#49421D]">{{ r.name }}</p>
                    <p class="truncate text-[10.5px] leading-4 text-muted">
                      @if (r.phone) { <span dir="ltr">{{ r.phone }}</span> · }
                      @if (r.governorate) { {{ r.governorate }} · }
                      {{ r.points }} نقطة
                    </p>
                  </div>
                  @if (tab() === 'pending') {
                    <div class="flex shrink-0 gap-1.5">
                      <button type="button" [disabled]="busy() === r.id" (click)="decide(r, 'rejected')"
                        class="inline-flex h-[35px] items-center gap-1.5 rounded-lg border-[0.67px] border-line px-2.5 text-[11px] text-danger-text transition hover:bg-danger-soft disabled:opacity-50">
                        <app-icon name="x-mark" [size]="16" /> رفض
                      </button>
                      <button type="button" [disabled]="busy() === r.id" (click)="decide(r, 'approved')"
                        class="inline-flex h-[35px] items-center gap-1.5 rounded-lg bg-primary-600 px-3 text-[11px] text-white transition hover:bg-primary-700 disabled:opacity-50">
                        @if (busy() === r.id) { <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> }
                        @else { <app-icon name="check" [size]="16" /> }
                        قبول
                      </button>
                    </div>
                  }
                </li>
              }
            </ul>
          }
        </div>
      </div>
    </app-dialog>
  `,
})
export class RegistrationsDialogComponent {
  private meetups = inject(MeetupsService);
  private notify = inject(NotifyService);

  open = model(false);
  meetup = input<Meetup | null>(null);
  initialTab = input<Tab>('pending');
  /** emitted after a request was approved or declined */
  changed = output<void>();

  readonly tabs: { value: Tab; label: string }[] = [
    { value: 'pending', label: 'طلبات الانضمام' },
    { value: 'approved', label: 'المسجلون' },
  ];
  tab = signal<Tab>('pending');
  items = signal<Registration[]>([]);
  pendingTotal = signal(0);
  loading = signal(false);
  loadError = signal('');
  busy = signal<string | null>(null);
  rows = computed<Row[]>(() => this.items().map(r => this.toRow(r)));

  constructor() {
    effect(() => {
      if (this.open() && this.meetup()) {
        const t = this.initialTab();
        untracked(() => {
          this.tab.set(t);
          this.load();
        });
      }
    });
  }

  setTab(t: Tab): void {
    if (this.tab() === t) return;
    this.tab.set(t);
    this.load();
  }

  load(): void {
    const m = this.meetup();
    if (!m) return;
    this.loading.set(true);
    this.loadError.set('');
    const tab = this.tab();
    this.meetups.registrations(m._id, { status: tab, limit: 500 }).subscribe({
      next: page => {
        if (this.tab() !== tab) return;
        this.items.set(page.items);
        if (tab === 'pending') this.pendingTotal.set(page.pagination?.total ?? page.items.length);
        this.loading.set(false);
      },
      error: (e: AppError) => {
        this.loadError.set(e?.message || 'تعذر تحميل القائمة');
        this.loading.set(false);
      },
    });
    if (tab !== 'pending') {
      this.meetups.registrations(m._id, { status: 'pending', limit: 1 }).subscribe({
        next: p => this.pendingTotal.set(p.pagination?.total ?? p.items.length),
        error: () => undefined,
      });
    }
  }

  decide(r: Row, status: 'approved' | 'rejected'): void {
    const m = this.meetup();
    if (!m || this.busy()) return;
    this.busy.set(r.id);
    this.meetups.updateRegistration(m._id, r.id, { status }).subscribe({
      next: () => {
        this.busy.set(null);
        this.items.update(list => list.filter(x => x._id !== r.id));
        this.pendingTotal.update(n => Math.max(0, n - 1));
        this.notify.success(status === 'approved' ? `تم قبول ${r.name}` : `تم رفض طلب ${r.name}`);
        this.changed.emit();
      },
      error: (e: AppError) => {
        this.busy.set(null);
        this.notify.error(e, status === 'approved' ? 'تعذر قبول الطلب' : 'تعذر رفض الطلب');
      },
    });
  }

  private toRow(r: Registration): Row {
    const u: Partial<RegistrationUser> = typeof r.user === 'object' && r.user ? r.user : {};
    return {
      id: r._id,
      name: u.name || 'متطوع',
      phone: u.phone || u.phone_number || '',
      governorate: u.governorate || '',
      points: u.impact_points ?? 0,
      avatar: u.profilePicture?.url ? mediaUrl(u.profilePicture, '') : '',
    };
  }
}
