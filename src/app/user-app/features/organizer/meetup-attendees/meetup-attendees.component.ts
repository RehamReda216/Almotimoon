import { Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EMPTY, expand, finalize, map, reduce } from 'rxjs';
import { Attendee, Meetup, Pagination } from '../../../../libs/models/api.models';
import { AdminService } from '../../../../libs/services/api/admin.service';
import { MeetupsService } from '../../../../libs/services/api/content.services';
import { NotifyService } from '../../../../libs/ui/notify.service';
import { BadgeComponent, EmptyStateComponent, LoaderComponent, PaginationComponent } from '../../../../libs/ui/ui.components';
import { FORMAT_PIPES } from '../../../../libs/utils/format';
import { ROLE_LABELS, TRUST_MARKS_TO_VERIFY } from '../../../../libs/utils/labels';

@Component({
  selector: 'app-meetup-attendees',
  standalone: true,
  imports: [RouterLink, LoaderComponent, EmptyStateComponent, PaginationComponent, BadgeComponent, ...FORMAT_PIPES],
  templateUrl: './meetup-attendees.component.html',
})
export class MeetupAttendeesComponent implements OnInit {
  id = input.required<string>();

  private meetups = inject(MeetupsService);
  private admin = inject(AdminService);
  private notify = inject(NotifyService);

  readonly roleLabels = ROLE_LABELS;
  readonly trustMarksToVerify = TRUST_MARKS_TO_VERIFY;

  meetup = signal<Meetup | null>(null);
  attendees = signal<Attendee[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);
  exporting = signal(false);
  markingId = signal<string | null>(null);
  page = 1;

  ngOnInit(): void {
    this.meetups.get(this.id()).subscribe({ next: m => this.meetup.set(m), error: err => this.notify.error(err) });
    this.load(1);
  }

  load(page = this.page): void {
    this.page = page;
    this.loading.set(true);
    this.meetups
      .attendees(this.id(), { page, per_page: 20 })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: res => {
          this.attendees.set(res.items);
          this.pagination.set(res.pagination);
        },
        error: err => this.notify.error(err),
      });
  }

  grantTrustMark(a: Attendee): void {
    this.markingId.set(a._id);
    this.admin
      .addTrustMark(a._id)
      .pipe(finalize(() => this.markingId.set(null)))
      .subscribe({
        next: () => {
          this.notify.success(`تم منح علامة ثقة لـ ${a.name}`);
          this.load();
        },
        error: err => this.notify.error(err),
      });
  }

  exportCsv(): void {
    this.exporting.set(true);
    const perPage = 100;
    this.meetups
      .attendees(this.id(), { page: 1, per_page: perPage })
      .pipe(
        map(res => ({ res, page: 1 })),
        expand(({ res, page }) =>
          res.pagination?.has_next_page
            ? this.meetups.attendees(this.id(), { page: page + 1, per_page: perPage }).pipe(map(next => ({ res: next, page: page + 1 })))
            : EMPTY,
        ),
        reduce((all, { res }) => all.concat(res.items), [] as Attendee[]),
        finalize(() => this.exporting.set(false)),
      )
      .subscribe({
        next: rows => this.download(rows),
        error: err => this.notify.error(err),
      });
  }

  private download(rows: Attendee[]): void {
    const escape = (v: string | undefined) => `"${(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      ['الاسم', 'البريد الإلكتروني', 'الهاتف', 'الصفة'].map(escape).join(','),
      ...rows.map(a => [a.name, a.email, a.phone_number, this.roleLabels[a.role]].map(escape).join(',')),
    ];
    // BOM so Excel opens Arabic correctly
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const title = this.meetup()?.title_ar || this.meetup()?.title_en || 'meetup';
    link.href = url;
    link.download = `attendees-${title.replace(/[\\/:*?"<>|]+/g, '_')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
