import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import {
  AttendanceStatus, Attendee, CompletedMeetup, Blog, Governorate, Kitchen, Meal, Meetup, MeetupQuery, Metadata, MyMeetups, Order, OrderStats,
  OrderStatus, PageQuery, Paged, Registration, RegistrationStatus, Review,
} from '../../models/api.models';
import { ApiClient, toFormData } from './api-client.service';

// ─── Public catalogue ─────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class MetadataService {
  private api = inject(ApiClient);
  get(): Observable<Metadata> {
    return this.api.get<Metadata>('/metadata');
  }
  private govs$?: Observable<Governorate[]>;
  /** The 27 Egyptian governorates `[{ar, en}]` (cached). */
  governorates(): Observable<Governorate[]> {
    return (this.govs$ ??= this.api.get<Governorate[]>('/metadata/governorates').pipe(shareReplay(1)));
  }
}

@Injectable({ providedIn: 'root' })
export class MealsService {
  private api = inject(ApiClient);
  /** query: page, per_page, q, category */
  list(query?: PageQuery): Observable<Paged<Meal>> {
    return this.api.getPaged<Meal>('/meals', query);
  }
  get(id: string): Observable<Meal> {
    return this.api.get<Meal>(`/meals/${id}`);
  }
  categories(): Observable<string[]> {
    return this.api.get<string[]>('/meals/categories');
  }
  byKitchen(kitchenId: string, query?: PageQuery): Observable<Paged<Meal>> {
    return this.api.getPaged<Meal>(`/meals/kitchen/${kitchenId}`, query);
  }
}

@Injectable({ providedIn: 'root' })
export class KitchensService {
  private api = inject(ApiClient);
  /** query: page, per_page, city, q */
  list(query?: PageQuery): Observable<Paged<Kitchen>> {
    return this.api.getPaged<Kitchen>('/kitchens', query);
  }
  get(id: string): Observable<Kitchen> {
    return this.api.get<Kitchen>(`/kitchens/${id}`);
  }
  meals(id: string, query?: PageQuery): Observable<Paged<Meal>> {
    return this.api.getPaged<Meal>(`/kitchens/${id}/meals`, query);
  }
}

export interface MeetupPayload {
  /** update only: ids of existing attachments to keep (others are deleted) */
  keep_attachments?: string[];
  title_ar: string;
  title_en?: string;
  description_ar?: string;
  description_en?: string;
  date: string; // ISO
  location_ar?: string;
  location_en?: string;
  city_ar?: string;
  city_en?: string;
  country_ar?: string;
  country_en?: string;
  latitude?: number;
  longitude?: number;
  number_of_needed_attendees?: number | null;
  number_of_needed_funds?: number;
  owner?: string; // admin only
  // redesign additions
  governorate?: string;
  meeting_point?: string;
  google_maps_url?: string;
  end_date?: string | null; // ISO
  target_meals?: number | null;
  beneficiaries_count?: number | null;
  /** null = open (no limit) */
  // number_of_needed_attendees above accepts null too
  registration_open?: boolean;
  requires_approval?: boolean;
}

export interface RegistrationUpdate {
  status?: 'approved' | 'rejected';
  task?: string;
  attendance?: AttendanceStatus;
  trust_mark?: boolean;
}

@Injectable({ providedIn: 'root' })
export class MeetupsService {
  private api = inject(ApiClient);
  /** query: page, limit, governorate, state (comma list), scope=mine|others, q, sort (newest|oldest = creation order; default date_asc), from, to (legacy: when, city) */
  list(query?: MeetupQuery): Observable<Paged<Meetup>> {
    return this.api.getPaged<Meetup>('/meetups', query);
  }
  get(id: string): Observable<Meetup> {
    return this.api.get<Meetup>(`/meetups/${id}`);
  }
  /** Campaign owner: meetups I host */
  mine(query?: PageQuery): Observable<Paged<Meetup>> {
    return this.api.getPaged<Meetup>('/meetups/mine', query);
  }
  create(payload: MeetupPayload, attachments: File[] = []): Observable<Meetup> {
    return this.api.post<Meetup>('/meetups', toFormData({ ...payload }, { attachments }));
  }
  update(id: string, payload: Partial<MeetupPayload>, attachments: File[] = []): Observable<Meetup> {
    return this.api.put<Meetup>(`/meetups/${id}`, toFormData({ ...payload }, { attachments }));
  }
  remove(id: string): Observable<unknown> {
    return this.api.delete(`/meetups/${id}`);
  }
  attendees(id: string, query?: PageQuery): Observable<Paged<Attendee>> {
    return this.api.getPaged<Attendee>(`/meetups/${id}/attendees`, query);
  }
  register(userId: string, meetupId: string): Observable<unknown> {
    return this.api.postRaw(`/users/${userId}/meetupregister`, { meetupId });
  }
  unregister(userId: string, meetupId: string, feedback?: string): Observable<unknown> {
    return this.api.postRaw(`/users/${userId}/meetupunregister`, { meetupId, ...(feedback ? { feedback } : {}) });
  }
  registeredBy(userId: string, query?: PageQuery): Observable<Paged<Meetup>> {
    return this.api.getPaged<Meetup>(`/users/${userId}/registered-meetups`, query);
  }

  // ── redesign (API_CONTRACT §2) ──
  /** Volunteer: join the meetup (pending when requires_approval). Returns the decorated meetup. */
  join(id: string): Observable<Meetup> {
    return this.api.post<Meetup>(`/meetups/${id}/join`);
  }
  /** Volunteer: leave with an optional reason (vol-apology). */
  leave(id: string, reason?: string): Observable<Meetup> {
    return this.api.post<Meetup>(`/meetups/${id}/leave`, reason ? { reason } : {});
  }
  /** Volunteer profile lists `{upcoming, past}` (past items carry my_review). */
  myMeetups(): Observable<MyMeetups> {
    return this.api.get<MyMeetups>('/users/me/meetups');
  }
  /** Owner/admin: إغلاق/فتح التسجيل */
  setRegistrationOpen(id: string, open: boolean): Observable<Meetup> {
    return this.api.patch<Meetup>(`/meetups/${id}/registration`, { open });
  }
  cancel(id: string, reason?: string): Observable<Meetup> {
    return this.api.post<Meetup>(`/meetups/${id}/cancel`, reason ? { reason } : {});
  }
  /** Marks completed and awards +10 impact points to attendees. */
  complete(id: string): Observable<CompletedMeetup> {
    return this.api.post<CompletedMeetup>(`/meetups/${id}/complete`);
  }
  registrations(id: string, query?: PageQuery & { status?: RegistrationStatus }): Observable<Paged<Registration>> {
    return this.api.getPaged<Registration>(`/meetups/${id}/registrations`, query);
  }
  updateRegistration(id: string, regId: string, changes: RegistrationUpdate): Observable<Registration> {
    return this.api.patch<Registration>(`/meetups/${id}/registrations/${regId}`, changes);
  }
  /** كشف الحضور: sets attendance_taken=true. */
  saveAttendance(id: string, items: { registration_id: string; attendance: AttendanceStatus; trust_mark?: boolean }[]): Observable<unknown> {
    return this.api.put(`/meetups/${id}/attendance`, { items });
  }
  /** Published reviews (public). */
  reviews(id: string, query?: PageQuery): Observable<Paged<Review>> {
    return this.api.getPaged<Review>(`/meetups/${id}/reviews`, query);
  }
  /** Volunteer with an approved registration on a past meetup → pending review. */
  addReview(id: string, rating: number, comment?: string): Observable<Review> {
    return this.api.post<Review>(`/meetups/${id}/reviews`, { rating, ...(comment ? { comment } : {}) });
  }
}

export interface BlogPayload {
  /** update only: ids of existing attachments to keep (others are deleted) */
  keep_attachments?: string[];
  title_ar: string;
  title_en: string;
  content_ar: string;
  content_en: string;
  excerpt_ar?: string;
  excerpt_en?: string;
  categories?: string[];
  date?: string;
  link?: string;
}

@Injectable({ providedIn: 'root' })
export class BlogsService {
  private api = inject(ApiClient);
  list(query?: PageQuery): Observable<Paged<Blog>> {
    return this.api.getPaged<Blog>('/blogs', query);
  }
  get(id: string): Observable<Blog> {
    return this.api.get<Blog>(`/blogs/${id}`);
  }
  /** Articles written by the signed-in content creator / admin. */
  mine(query?: PageQuery): Observable<Paged<Blog>> {
    return this.api.getPaged<Blog>('/blogs/mine', query);
  }
  create(payload: BlogPayload, files: { thumbnail?: File | null; attachments?: File[] } = {}): Observable<Blog> {
    return this.api.post<Blog>('/blogs', toFormData({ ...payload }, files));
  }
  update(id: string, payload: Partial<BlogPayload>, files: { thumbnail?: File | null; attachments?: File[] } = {}): Observable<Blog> {
    return this.api.put<Blog>(`/blogs/${id}`, toFormData({ ...payload }, files));
  }
  remove(id: string): Observable<unknown> {
    return this.api.delete(`/blogs/${id}`);
  }
}

// ─── Volunteer orders ─────────────────────────────────────────────────────────

export interface CreateOrderPayload {
  kitchen_id: string;
  items: { meal_id: string; quantity: number }[];
  special_instructions?: string;
}

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private api = inject(ApiClient);
  create(payload: CreateOrderPayload): Observable<Order> {
    return this.api.post<Order>('/orders', payload);
  }
  /** Exact totals for the signed-in volunteer (all orders, not one page). */
  stats(): Observable<OrderStats> {
    return this.api.get<OrderStats>('/orders/stats');
  }
  /** query: page, per_page, status */
  mine(query?: PageQuery): Observable<Paged<Order>> {
    return this.api.getPaged<Order>('/orders', query);
  }
  get(id: string): Observable<Order> {
    return this.api.get<Order>(`/orders/${id}`);
  }
  cancel(id: string): Observable<Order> {
    return this.api.delete<Order>(`/orders/${id}`);
  }
  confirmDelivery(id: string): Observable<Order> {
    return this.api.post<Order>(`/orders/${id}/confirm-delivery`);
  }
}

export type KitchenOrderAction = Exclude<OrderStatus, 'pending'>;
