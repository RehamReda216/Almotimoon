import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AdminStats, ApprovalStatus, Kitchen, Metadata, Order, PageQuery, Paged, Role, UnregistrationFeedback, User,
} from '../../models/api.models';
import { ApiClient } from './api-client.service';

/** Admin-only endpoints (role=admin). Meetups and blogs reuse MeetupsService / BlogsService. */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private api = inject(ApiClient);

  stats(): Observable<AdminStats> {
    return this.api.get<AdminStats>('/admin/stats');
  }

  updateMetadata(values: Partial<Metadata>): Observable<Metadata> {
    return this.api.put<Metadata>('/admin/metadata', values);
  }

  /** query: page, per_page, role, q */
  users(query?: PageQuery): Observable<Paged<User>> {
    return this.api.getPaged<User>('/users', query);
  }

  user(id: string): Observable<User> {
    return this.api.get<User>(`/users/${id}`);
  }

  setRole(userId: string, role: Role): Observable<unknown> {
    return this.api.put(`/users/${userId}`, { role });
  }

  /** campaignOwner or admin */
  addTrustMark(userId: string): Observable<unknown> {
    return this.api.post(`/users/${userId}/trust-mark`);
  }

  /** query: page, per_page, status, q */
  kitchens(query?: PageQuery): Observable<Paged<Kitchen>> {
    return this.api.getPaged<Kitchen>('/admin/kitchens', query);
  }

  kitchen(id: string): Observable<Kitchen> {
    return this.api.get<Kitchen>(`/admin/kitchens/${id}`);
  }

  setKitchenApproval(id: string, status: ApprovalStatus, reason = ''): Observable<Kitchen> {
    return this.api.patch<Kitchen>(`/admin/kitchens/${id}/approval`, { status, reason });
  }

  setKitchenActive(id: string, is_active: boolean): Observable<Kitchen> {
    return this.api.patch<Kitchen>(`/admin/kitchens/${id}/active`, { is_active });
  }

  /** query: page, per_page, status, kitchen_id */
  orders(query?: PageQuery): Observable<Paged<Order>> {
    return this.api.getPaged<Order>('/admin/orders', query);
  }

  unregistrationFeedbacks(query?: PageQuery): Observable<Paged<UnregistrationFeedback>> {
    return this.api.getPaged<UnregistrationFeedback>('/users/unregistration-feedbacks', query);
  }
}
