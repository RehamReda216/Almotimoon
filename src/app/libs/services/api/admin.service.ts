import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AccountStatus, AdminDashboard, AdminGrowth, AdminMeetupRow, AdminMeetupsPage, AdminOrganizer, AdminStats, AdminVolunteer, AdminVolunteerDetail,
  ApplicationAction, ApplicationStatus, ApprovalStatus, Feedback, FeedbackStatus, FeedbackType, GrowthPeriod, Kitchen, Metadata,
  Order, OrganizerApplication, PageQuery, Paged, Role, UnregistrationFeedback, User,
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

  // ── redesign dashboard (API_CONTRACT §10) ──

  dashboard(): Observable<AdminDashboard> {
    return this.api.get<AdminDashboard>('/admin/dashboard');
  }

  growth(period: GrowthPeriod = 'weekly'): Observable<AdminGrowth> {
    return this.api.get<AdminGrowth>('/admin/growth', { period });
  }

  /** query: q, status=active|inactive|blacklisted, page, limit */
  volunteers(query?: PageQuery & { q?: string; status?: 'active' | 'inactive' | 'blacklisted' }): Observable<Paged<AdminVolunteer>> {
    return this.api.getPaged<AdminVolunteer>('/admin/volunteers', query);
  }

  volunteer(id: string): Observable<AdminVolunteerDetail> {
    return this.api.get<AdminVolunteerDetail>(`/admin/volunteers/${id}`);
  }

  setUserStatus(id: string, account_status: AccountStatus): Observable<User> {
    return this.api.patch<User>(`/admin/users/${id}/status`, { account_status });
  }

  deleteUser(id: string): Observable<unknown> {
    return this.api.delete(`/admin/users/${id}`);
  }

  /** query: q, status=active|suspended */
  organizers(query?: PageQuery & { q?: string; status?: 'active' | 'suspended' }): Observable<Paged<AdminOrganizer>> {
    return this.api.getPaged<AdminOrganizer>('/admin/organizers', query);
  }

  /** query: q, state. Includes `counts` per state for the filter bubbles. */
  meetups(query?: PageQuery & { q?: string; state?: string }): Observable<AdminMeetupsPage> {
    return this.api.getPagedWith<AdminMeetupRow, Pick<AdminMeetupsPage, 'counts'>>('/admin/meetups', query);
  }

  /** query: type, status, user */
  feedback(query?: PageQuery & { type?: FeedbackType; status?: FeedbackStatus; user?: string }): Observable<Paged<Feedback>> {
    return this.api.getPaged<Feedback>('/admin/feedback', query);
  }

  setFeedbackStatus(id: string, status: FeedbackStatus): Observable<Feedback> {
    return this.api.patch<Feedback>(`/admin/feedback/${id}`, { status });
  }

  applications(query?: PageQuery & { status?: ApplicationStatus }): Observable<Paged<OrganizerApplication>> {
    return this.api.getPaged<OrganizerApplication>('/admin/organizer-applications', query);
  }

  /** schedule interview / approve (role → campaignOwner) / reject */
  updateApplication(id: string, action: ApplicationAction): Observable<OrganizerApplication> {
    return this.api.patch<OrganizerApplication>(`/admin/organizer-applications/${id}`, action);
  }
}
