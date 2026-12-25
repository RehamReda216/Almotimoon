import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse, PageQuery, Paged } from '../../models/api.models';

/** Thin wrapper around HttpClient that unwraps the API envelope `{ data, pagination_data }`. */
@Injectable({ providedIn: 'root' })
export class ApiClient {
  private http = inject(HttpClient);
  readonly base = environment.apiUrl;

  url(path: string): string {
    return `${this.base}${path.startsWith('/') ? path : '/' + path}`;
  }

  params(query?: PageQuery): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== null && value !== '') params = params.set(key, String(value));
    }
    return params;
  }

  get<T>(path: string, query?: PageQuery): Observable<T> {
    return this.http.get<ApiResponse<T>>(this.url(path), { params: this.params(query) }).pipe(map(r => r.data));
  }

  getPaged<T>(path: string, query?: PageQuery): Observable<Paged<T>> {
    return this.http.get<ApiResponse<T[]>>(this.url(path), { params: this.params(query) }).pipe(
      map(r => ({ items: r.data ?? [], pagination: r.has_pagination ? r.pagination_data ?? null : null })),
    );
  }

  /**
   * Paginated endpoint whose `data` is an object `{items, ...extra}` (notifications → unread_count,
   * admin meetups → counts). Returns `{items, pagination, ...extra}`.
   */
  getPagedWith<T, X extends object>(path: string, query?: PageQuery): Observable<Paged<T> & X> {
    return this.http.get<ApiResponse<{ items: T[] } & X>>(this.url(path), { params: this.params(query) }).pipe(
      map(r => ({ ...(r.data ?? ({} as X)), items: r.data?.items ?? [], pagination: r.has_pagination ? r.pagination_data ?? null : null })),
    );
  }

  post<T>(path: string, body: unknown = {}): Observable<T> {
    return this.http.post<ApiResponse<T>>(this.url(path), body).pipe(map(r => r.data));
  }

  /** POST returning the full envelope (when only `message` matters). */
  postRaw(path: string, body: unknown = {}): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(this.url(path), body);
  }

  put<T>(path: string, body: unknown = {}): Observable<T> {
    return this.http.put<ApiResponse<T>>(this.url(path), body).pipe(map(r => r.data));
  }

  patch<T>(path: string, body: unknown = {}): Observable<T> {
    return this.http.patch<ApiResponse<T>>(this.url(path), body).pipe(map(r => r.data));
  }

  delete<T>(path: string, body?: unknown): Observable<T> {
    return this.http.delete<ApiResponse<T>>(this.url(path), { body }).pipe(map(r => r.data));
  }
}

/**
 * Build multipart/form-data. Arrays and plain objects are JSON-encoded
 * (the backend's parseJsonFields middleware decodes them); File / File[] are appended as files.
 */
export function toFormData(fields: Record<string, unknown>, files: Record<string, File | File[] | null | undefined> = {}): FormData {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value) || (typeof value === 'object' && !(value instanceof Date))) {
      fd.append(key, JSON.stringify(value));
    } else if (value instanceof Date) {
      fd.append(key, value.toISOString());
    } else {
      fd.append(key, String(value));
    }
  }
  for (const [key, value] of Object.entries(files)) {
    if (!value) continue;
    (Array.isArray(value) ? value : [value]).forEach(f => fd.append(key, f));
  }
  return fd;
}
