import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Attendee, Blog, Kitchen, Meal, Meetup, Metadata, Order, OrderStats, OrderStatus, PageQuery, Paged,
} from '../../models/api.models';
import { ApiClient, toFormData } from './api-client.service';

// ─── Public catalogue ─────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class MetadataService {
  private api = inject(ApiClient);
  get(): Observable<Metadata> {
    return this.api.get<Metadata>('/metadata');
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
  number_of_needed_attendees?: number;
  number_of_needed_funds?: number;
  owner?: string; // admin only
}

@Injectable({ providedIn: 'root' })
export class MeetupsService {
  private api = inject(ApiClient);
  /** query: page, per_page, when=upcoming|past, city */
  list(query?: PageQuery): Observable<Paged<Meetup>> {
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
