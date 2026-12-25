import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Meetup } from '../../../../libs/models/api.models';
import { AuthService } from '../../../../libs/services/api/auth.service';
import { MeetupsService } from '../../../../libs/services/api/content.services';
import { SessionService } from '../../../../libs/services/session.service';
import { ConfirmService } from '../../../../libs/ui/confirm.service';
import { NotifyService } from '../../../../libs/ui/notify.service';
import { meetupErrorMessage } from './meetup-helpers';

/**
 * Join / leave a meetup as a volunteer (used by /meetups and /meetups/:id).
 * Pages render <app-leave-meetup-dialog /> once; it reads `leaveTarget` from here.
 */
@Injectable({ providedIn: 'root' })
export class MeetupRegistrationService {
  private api = inject(MeetupsService);
  private auth = inject(AuthService);
  private session = inject(SessionService);
  private router = inject(Router);
  private confirm = inject(ConfirmService);
  private notify = inject(NotifyService);

  /** id of the meetup with a request in flight */
  readonly busyId = signal<string | null>(null);
  /** meetup whose leave dialog is open */
  readonly leaveTarget = signal<Meetup | null>(null);
  private leaveResolve: ((m: Meetup | null) => void) | null = null;

  /** Guests are sent to login and come back to `returnUrl` (with ?join=<id> so the join resumes). */
  goLogin(meetupId: string, returnPath: string): void {
    this.router.navigate(['/auth/login'], { queryParams: { returnUrl: `${returnPath}?join=${meetupId}` } });
  }

  /** Returns the updated meetup, or null when nothing changed (error, guest redirect). */
  async join(m: Meetup, returnPath: string): Promise<Meetup | null> {
    if (this.busyId()) return null;
    if (!this.session.isLoggedIn()) {
      this.goLogin(m._id, returnPath);
      return null;
    }
    if (!this.session.isUser()) {
      this.notify.info('الانضمام للتجمعات متاح لحسابات المتطوعين فقط');
      return null;
    }
    this.busyId.set(m._id);
    try {
      const updated = await firstValueFrom(this.api.join(m._id));
      this.auth.loadProfile().subscribe({ error: () => {} });
      if (updated.my_registration?.status === 'pending') {
        void this.confirm.success({
          variant: 'simple',
          title: 'تم إرسال طلب الانضمام',
          message: 'سيراجع المنظم طلبك، وسنرسل لك إشعارًا فور قبوله.',
          actionText: 'حسنًا',
        });
      } else {
        void this.confirm.success({ title: 'تم انضمامك للتجمع بنجاح، جزاك الله خيرًا' });
      }
      return updated;
    } catch (err) {
      this.notify.error(meetupErrorMessage(err));
      // the meetup may have filled up or closed meanwhile
      return await firstValueFrom(this.api.get(m._id)).catch(() => null);
    } finally {
      this.busyId.set(null);
    }
  }

  /** Opens the reason dialog (vol-apology); resolves with the updated meetup, or null if cancelled/failed. */
  requestLeave(m: Meetup): Promise<Meetup | null> {
    this.leaveResolve?.(null);
    this.leaveTarget.set(m);
    return new Promise(resolve => (this.leaveResolve = resolve));
  }

  /** Called by the dialog. */
  async confirmLeave(reason: string): Promise<boolean> {
    const m = this.leaveTarget();
    if (!m || this.busyId()) return false;
    this.busyId.set(m._id);
    try {
      const updated = await firstValueFrom(this.api.leave(m._id, reason.trim() || undefined));
      this.auth.loadProfile().subscribe({ error: () => {} });
      this.notify.success(m.my_registration?.status === 'pending' ? 'تم إلغاء طلب الانضمام' : 'تم تسجيل اعتذارك عن الحضور، نتمنى رؤيتك في تجمع قادم');
      this.finishLeave(updated);
      return true;
    } catch (err) {
      this.notify.error(meetupErrorMessage(err));
      return false;
    } finally {
      this.busyId.set(null);
    }
  }

  cancelLeave(): void {
    this.finishLeave(null);
  }

  private finishLeave(result: Meetup | null): void {
    this.leaveTarget.set(null);
    const resolve = this.leaveResolve;
    this.leaveResolve = null;
    resolve?.(result);
  }
}
