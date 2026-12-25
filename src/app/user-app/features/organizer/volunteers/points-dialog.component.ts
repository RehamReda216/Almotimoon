import { ChangeDetectionStrategy, Component, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OrganizerVolunteer } from '../../../../libs/models/api.models';
import { OrganizerService } from '../../../../libs/services/api/community.services';
import { DialogComponent, NotifyService } from '../../../../libs/ui/design';

/** "إضافة نقاط": manual impact points (1..100) for a volunteer. No Figma frame; styled like org-d5. */
@Component({
  selector: 'app-org-points-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DialogComponent],
  template: `
    <app-dialog [(open)]="open" look="dialog" size="md" title="إضافة نقاط" (closed)="error.set('')">
      @if (volunteer(); as v) {
        <form class="flex flex-col pt-[14px]" (ngSubmit)="save(v)" novalidate>
          <p class="text-start text-[13px] leading-5 text-ink">
            رصيد <b class="font-bold text-success">{{ v.name }}</b> الحالي: {{ v.impact_points }} نقطة
          </p>
          <div class="mt-4 flex flex-wrap gap-2" role="group" aria-label="اختيار سريع">
            @for (n of quick; track n) {
              <button type="button" class="h-9 rounded-full px-4 text-[12px] font-bold transition"
                [class]="points === n ? 'bg-[#F8EFD0] text-[#80631D] ring-2 ring-[#C09324]/40' : 'bg-white text-ink border-[0.67px] border-line hover:bg-[#F8EFD0]/60'"
                [attr.aria-pressed]="points === n" (click)="points = n" dir="ltr">+{{ n }}</button>
            }
          </div>
          <label class="mt-[14px] block text-start text-[11px] font-medium leading-4 text-ink-soft" for="org-points">عدد النقاط (1 – 100)</label>
          <input id="org-points" name="points" type="number" inputmode="numeric" min="1" max="100" step="1" [(ngModel)]="points"
            class="mt-2 h-10 w-full rounded-lg border-[0.67px] border-[#DCE3DA] bg-paper px-3 text-[13px] text-ink outline-none focus:border-primary-500 focus:ring-0" />
          <label class="mt-[14px] block text-start text-[11px] font-medium leading-4 text-ink-soft" for="org-points-reason">السبب (اختياري)</label>
          <input id="org-points-reason" name="reason" type="text" maxlength="200" [(ngModel)]="reason" placeholder="مثال: التزام وتميز في التوزيع"
            class="mt-2 h-10 w-full rounded-lg border-[0.67px] border-[#DCE3DA] bg-paper px-3 text-[13px] text-ink outline-none placeholder:text-[#49421D]/50 focus:border-primary-500 focus:ring-0" />
          @if (error()) { <p class="mt-2 text-[11px] text-danger-text" role="alert">{{ error() }}</p> }
          <button type="submit" [disabled]="saving()" [attr.aria-busy]="saving()"
            class="mt-[14px] flex h-[51px] w-full items-center justify-center gap-2 rounded-lg bg-primary-600 text-[16px] leading-6 text-white shadow-[0_8px_20px_rgba(74,130,102,0.2)] transition hover:bg-primary-700 disabled:opacity-60">
            @if (saving()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> }
            <span aria-hidden="true">★</span> إضافة النقاط
          </button>
        </form>
      }
    </app-dialog>
  `,
})
export class OrgPointsDialogComponent {
  private organizer = inject(OrganizerService);
  private notify = inject(NotifyService);

  open = model(false);
  volunteer = input<OrganizerVolunteer | null>(null);
  /** new impact_points total */
  saved = output<{ id: string; impact_points: number }>();

  readonly quick = [5, 10, 20, 50];
  points: number | null = 10;
  reason = '';
  saving = signal(false);
  error = signal('');

  constructor() {
    effect(() => {
      if (this.open()) untracked(() => {
        this.points = 10;
        this.reason = '';
        this.error.set('');
      });
    });
  }

  save(v: OrganizerVolunteer): void {
    const n = Number(this.points);
    if (!Number.isInteger(n) || n < 1 || n > 100) return this.error.set('عدد النقاط يجب أن يكون رقمًا صحيحًا من 1 إلى 100');
    this.saving.set(true);
    this.organizer.addPoints(v._id, n, this.reason.trim() || undefined).subscribe({
      next: res => {
        this.saving.set(false);
        const total = (res as { impact_points?: number } | null)?.impact_points ?? v.impact_points + n;
        this.notify.success(`تمت إضافة ${n} نقطة لـ ${v.name}`);
        this.saved.emit({ id: v._id, impact_points: total });
        this.open.set(false);
      },
      error: e => {
        this.saving.set(false);
        this.error.set(e?.message || 'تعذر إضافة النقاط');
      },
    });
  }
}
