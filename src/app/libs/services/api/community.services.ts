import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import {
  AccountStatus, AppNotification, Feedback, FeedbackStatus, FeedbackType, LeaderboardEntry, NotificationsPage, OrganizerApplication,
  OrganizerApplicationPayload, OrganizerStats, OrganizerVolunteer, OrganizerVolunteerQuery, PageQuery, Paged, Review, ReviewStatus,
  SiteSettings,
} from '../../models/api.models';
import { ApiClient } from './api-client.service';

/** Reviews moderation (contract §4). Creating/listing a meetup's reviews lives in MeetupsService. */
@Injectable({ providedIn: 'root' })
export class ReviewsService {
  private api = inject(ApiClient);
  /** Organizer/admin moderation queue. query: status, meetup, page, limit */
  forOrganizer(query?: PageQuery & { status?: ReviewStatus; meetup?: string }): Observable<Paged<Review>> {
    return this.api.getPaged<Review>('/organizer/reviews', query);
  }
  /** published = approve & publish / republish, rejected, hidden = remove from display */
  setStatus(id: string, status: Exclude<ReviewStatus, 'pending'>): Observable<Review> {
    return this.api.patch<Review>(`/reviews/${id}`, { status });
  }
}

/** Suggestions & complaints (contract §5). Admin listing lives in AdminService. */
@Injectable({ providedIn: 'root' })
export class FeedbackService {
  private api = inject(ApiClient);
  send(type: FeedbackType, message: string, meetup_id?: string, against_user_id?: string): Observable<Feedback> {
    return this.api.post<Feedback>('/feedback', {
      type, message, ...(meetup_id ? { meetup_id } : {}), ...(against_user_id ? { against_user_id } : {}),
    });
  }
  /** Feedback on the caller's meetups. */
  forOrganizer(query?: PageQuery & { type?: FeedbackType }): Observable<Paged<Feedback>> {
    return this.api.getPaged<Feedback>('/organizer/feedback', query);
  }
  setOrganizerStatus(id: string, status: FeedbackStatus): Observable<Feedback> {
    return this.api.patch<Feedback>(`/organizer/feedback/${id}`, { status });
  }
}

/** "Become an organizer" applications (contract §6). Admin review lives in AdminService. */
@Injectable({ providedIn: 'root' })
export class OrganizerApplicationsService {
  private api = inject(ApiClient);
  /** 409 when the user already has an open application. */
  submit(payload: OrganizerApplicationPayload): Observable<OrganizerApplication> {
    return this.api.post<OrganizerApplication>('/organizer-applications', payload);
  }
  /** Latest application or null. */
  mine(): Observable<OrganizerApplication | null> {
    return this.api.get<OrganizerApplication | null>('/organizer-applications/mine');
  }
}

/** Organizer workspace (role campaignOwner or admin, contract §7). */
@Injectable({ providedIn: 'root' })
export class OrganizerService {
  private api = inject(ApiClient);
  stats(): Observable<OrganizerStats> {
    return this.api.get<OrganizerStats>('/organizer/stats');
  }
  /** query: q, governorate, sort=points|participation, meetup, page, limit */
  volunteers(query?: OrganizerVolunteerQuery): Observable<Paged<OrganizerVolunteer>> {
    return this.api.getPaged<OrganizerVolunteer>('/organizer/volunteers', query);
  }
  /** Auto-save note / task. */
  updateVolunteer(userId: string, changes: { organizer_note?: string; task?: string; meetup_id?: string }): Observable<unknown> {
    return this.api.patch(`/organizer/volunteers/${userId}`, changes);
  }
  /** تعطيل / تفعيل الحساب */
  setVolunteerStatus(userId: string, account_status: Extract<AccountStatus, 'active' | 'suspended'>): Observable<unknown> {
    return this.api.patch(`/organizer/volunteers/${userId}/status`, { account_status });
  }
  /** points 1..100 */
  addPoints(userId: string, points: number, reason?: string): Observable<unknown> {
    return this.api.post(`/organizer/volunteers/${userId}/points`, { points, ...(reason ? { reason } : {}) });
  }
  taskRoles(): Observable<string[]> {
    return this.api.get<string[]>('/organizer/task-roles');
  }
  saveTaskRoles(roles: string[]): Observable<string[]> {
    return this.api.put<string[]>('/organizer/task-roles', { roles });
  }
  /** Queues an email to each volunteer (max 200, rate-limited). */
  email(user_ids: string[], subject: string, body: string): Observable<unknown> {
    return this.api.post('/organizer/email', { user_ids, subject, body });
  }
}

/** Site settings singleton (contract §8). */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private api = inject(ApiClient);
  public(): Observable<SiteSettings> {
    return this.api.get<SiteSettings>('/settings/public');
  }
  /** campaignOwner: volunteer_guide, whatsapp_url; admin: all fields */
  update(values: Partial<SiteSettings>): Observable<SiteSettings> {
    return this.api.put<SiteSettings>('/settings', values);
  }
}

/** Leaderboard & volunteer-facing user endpoints (contract §3). */
@Injectable({ providedIn: 'root' })
export class UsersService {
  private api = inject(ApiClient);
  leaderboard(limit = 10): Observable<LeaderboardEntry[]> {
    return this.api.get<LeaderboardEntry[]>('/users/leaderboard', { limit });
  }
}

/**
 * Header bell notifications (contract §9). Keeps a shared `unreadCount` signal so the header badge
 * and any page stay in sync.
 */
@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private api = inject(ApiClient);
  readonly unreadCount = signal(0);
  readonly items = signal<AppNotification[]>([]);
  readonly hasUnread = computed(() => this.unreadCount() > 0);

  /** query: unread=1, page, limit. Updates `unreadCount` / `items`. */
  list(query?: PageQuery & { unread?: 0 | 1 }): Observable<NotificationsPage> {
    return this.api.getPagedWith<AppNotification, { unread_count: number }>('/notifications', query).pipe(
      tap(r => {
        this.unreadCount.set(r.unread_count ?? 0);
        if (!query?.page || query.page === 1) this.items.set(r.items);
      }),
    );
  }

  readAll(): Observable<unknown> {
    return this.api.patch('/notifications/read-all').pipe(
      tap(() => {
        this.unreadCount.set(0);
        this.items.update(list => list.map(n => ({ ...n, read: true })));
      }),
    );
  }

  read(id: string): Observable<unknown> {
    return this.api.patch(`/notifications/${id}/read`).pipe(
      tap(() => {
        const was = this.items().find(n => n._id === id);
        if (was && !was.read) this.unreadCount.update(c => Math.max(0, c - 1));
        this.items.update(list => list.map(n => (n._id === id ? { ...n, read: true } : n)));
      }),
    );
  }

  reset(): void {
    this.unreadCount.set(0);
    this.items.set([]);
  }
}
