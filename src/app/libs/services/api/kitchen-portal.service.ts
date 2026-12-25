import { Injectable, inject } from '@angular/core';
import { Observable, switchMap, tap } from 'rxjs';
import { Kitchen, KitchenLocation, Meal, Order, OrderStatus, PageQuery, Paged, Tokens } from '../../models/api.models';
import { SessionService } from '../session.service';
import { ApiClient, toFormData } from './api-client.service';

export interface KitchenRegisterPayload {
  name_ar: string;
  name_en: string;
  description_ar?: string;
  description_en?: string;
  email: string;
  password: string;
  phone_number: string;
  manager_name?: string;
  location?: KitchenLocation;
}

export interface KitchenProfileUpdate {
  name_ar?: string;
  name_en?: string;
  description_ar?: string;
  description_en?: string;
  phone_number?: string;
  manager_name?: string;
  password?: string;
  location?: KitchenLocation;
}

export interface MealPayload {
  /** update only: ids of existing attachments to keep (others are deleted) */
  keep_attachments?: string[];
  name_ar: string;
  name_en?: string;
  description_ar?: string;
  description_en?: string;
  price: number;
  prepartion_time?: number;
  min_number_of_servings?: number;
  max_number_of_servings?: number;
  categories?: string[];
  is_available?: boolean;
  stock_quantity?: number | null;
}

/** Everything a signed-in kitchen (restaurant / home kitchen) does. */
@Injectable({ providedIn: 'root' })
export class KitchenPortalService {
  private api = inject(ApiClient);
  private session = inject(SessionService);

  register(payload: KitchenRegisterPayload): Observable<Kitchen> {
    return this.api.post<Tokens & { kitchenId: string }>('/kitchens/register', payload).pipe(
      tap(res => this.session.start('kitchen', res)),
      switchMap(() => this.loadProfile()),
    );
  }

  login(email: string, password: string): Observable<Kitchen> {
    return this.api.post<Tokens>('/kitchens/login', { email, password }).pipe(
      tap(tokens => this.session.start('kitchen', tokens)),
      switchMap(() => this.loadProfile()),
    );
  }

  forgotPassword(email: string): Observable<unknown> {
    return this.api.postRaw('/kitchens/forgot-password', { email });
  }

  resetPassword(token: string, password: string): Observable<unknown> {
    return this.api.postRaw('/kitchens/reset-password', { token, password });
  }

  logout(): void {
    const refreshToken = this.session.refreshToken;
    this.api.post('/kitchens/logout', { refreshToken: refreshToken ?? '' }).subscribe({ error: () => undefined });
    this.session.clear('/home');
  }

  loadProfile(): Observable<Kitchen> {
    return this.api.get<Kitchen>('/kitchens/profile').pipe(tap(k => this.session.kitchen.set(k)));
  }

  updateProfile(fields: KitchenProfileUpdate, files: { profilePicture?: File | null; coverImage?: File | null } = {}): Observable<Kitchen> {
    return this.api.put<Kitchen>('/kitchens/profile', toFormData({ ...fields }, files)).pipe(
      tap(k => this.session.kitchen.set(k)),
    );
  }

  myMeals(query?: PageQuery): Observable<Paged<Meal>> {
    return this.api.getPaged<Meal>('/kitchens/my-meals', { per_page: 100, ...query });
  }

  createMeal(payload: MealPayload, attachments: File[] = []): Observable<Meal> {
    return this.api.post<Meal>('/meals', toFormData({ ...payload }, { attachments }));
  }

  updateMeal(id: string, payload: Partial<MealPayload>, attachments: File[] = []): Observable<Meal> {
    // multipart can't carry null: an empty string tells the API to clear the stock limit
    const fields: Record<string, unknown> = { ...payload };
    if (payload.stock_quantity === null) fields['stock_quantity'] = '';
    return this.api.put<Meal>(`/meals/${id}`, toFormData(fields, { attachments }));
  }

  setMealAvailability(id: string, is_available: boolean): Observable<Meal> {
    return this.api.put<Meal>(`/meals/${id}`, { is_available });
  }

  deleteMeal(id: string): Observable<unknown> {
    return this.api.delete(`/meals/${id}`);
  }

  /** query: page, per_page, status */
  orders(query?: PageQuery): Observable<Paged<Order>> {
    return this.api.getPaged<Order>('/kitchens/my-orders', query);
  }

  updateOrderStatus(orderId: string, status: Exclude<OrderStatus, 'pending'>, estimated_minutes?: number): Observable<Order> {
    return this.api.put<Order>(`/kitchens/orders/${orderId}/status`, {
      status, ...(estimated_minutes !== undefined ? { estimated_minutes } : {}),
    });
  }
}

/** Next statuses a kitchen may move an order to (mirrors backend KITCHEN_TRANSITIONS). */
export const KITCHEN_NEXT_STATUS: Record<OrderStatus, Exclude<OrderStatus, 'pending'>[]> = {
  pending: ['accepted', 'cancelled'],
  accepted: ['preparing', 'ready', 'cancelled'],
  preparing: ['ready'],
  ready: ['picked_up'],
  picked_up: ['completed'],
  completed: [],
  cancelled: [],
};
