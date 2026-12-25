import { HttpBackend, HttpClient } from '@angular/common/http';
import { TUNNEL_HEADERS } from '../../interceptors/tunnel.interceptor';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, finalize, map, of, shareReplay, switchMap, tap } from 'rxjs';
import { ApiResponse, AuthProviders, ReferralSource, RegisterResult, Session, Tokens, User } from '../../models/api.models';
import { SessionService } from '../session.service';
import { ApiClient, toFormData } from './api-client.service';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone_number?: string;
}

export interface ProfileUpdate {
  name?: string;
  phone_number?: string;
  address?: string;
  password?: string;
  title?: string;
  governorate?: string;
  national_id?: string;
}

export type OtpPurpose = 'verify' | 'reset';

/** Volunteer / staff authentication and own profile. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiClient);
  private session = inject(SessionService);
  /** HttpClient that bypasses interceptors (used for token refresh). */
  private rawHttp = new HttpClient(inject(HttpBackend));

  /** 201 → `{email, verification_required, resend_in}`; no tokens until verifyEmail(). */
  register(payload: RegisterPayload): Observable<RegisterResult> {
    return this.api.post<RegisterResult>('/users/register', payload);
  }

  /** Verifies the 4-digit code and starts the session (same as login). */
  verifyEmail(email: string, code: string): Observable<User> {
    return this.api.post<Session>('/users/verify-email', { email, code }).pipe(
      tap(s => {
        this.session.start('user', { accessToken: s.accessToken, refreshToken: s.refreshToken });
        if (s.user) this.session.user.set(s.user);
      }),
      map(s => s.user),
    );
  }

  /** Always 200 `{resend_in}`; 429 inside the 60 s cooldown. */
  resendOtp(email: string, purpose: OtpPurpose = 'verify'): Observable<{ resend_in: number }> {
    return this.api.post<{ resend_in: number }>('/users/resend-otp', { email, purpose });
  }

  /** Step 2 of the reset flow → single-use reset_token for resetPassword(). */
  verifyResetCode(email: string, code: string): Observable<{ reset_token: string }> {
    return this.api.post<{ reset_token: string }>('/users/verify-reset-code', { email, code });
  }

  setReferralSource(source: ReferralSource): Observable<User> {
    return this.api.post<User>('/users/referral-source', { source }).pipe(tap(u => u && this.session.user.set(u)));
  }

  changeEmail(email: string, password: string): Observable<User> {
    return this.api.put<User>('/users/me/email', { email, password }).pipe(tap(u => u && this.session.user.set(u)));
  }

  changePassword(current_password: string, new_password: string): Observable<unknown> {
    return this.api.put('/users/me/password', { current_password, new_password });
  }

  /** Deletes the account (OAuth users send no password) and clears the session. */
  deleteAccount(password?: string): Observable<unknown> {
    return this.api.delete('/users/me', password ? { password } : {}).pipe(tap(() => this.session.clear('/home')));
  }

  login(email: string, password: string): Observable<User | null> {
    // AS BUILT: login also returns `user`
    return this.api.post<Tokens & { user?: User }>('/users/login', { email, password }).pipe(
      tap(res => {
        this.session.start('user', { accessToken: res.accessToken, refreshToken: res.refreshToken });
        if (res.user) this.session.user.set(res.user);
      }),
      map(res => res.user ?? null),
    );
  }

  /** Completes an OAuth sign-in: swaps the one-time code for tokens. */
  exchangeOAuthCode(code: string): Observable<void> {
    return this.api.post<Tokens>('/users/auth/exchange', { code }).pipe(
      tap(tokens => this.session.start('user', tokens)),
      map(() => undefined),
    );
  }

  providers(): Observable<AuthProviders> {
    return this.api.get<AuthProviders>('/users/auth/providers').pipe(
      catchError(() => of({ local: true, google: false, facebook: false })),
    );
  }

  oauthUrl(provider: 'google' | 'facebook'): string {
    return this.api.url(`/users/auth/${provider}`);
  }

  /** Sends a 4-digit reset code. Always 200 `{resend_in}`. */
  forgotPassword(email: string): Observable<{ resend_in: number }> {
    return this.api.post<{ resend_in: number }>('/users/forgot-password', { email });
  }

  resetPassword(token: string, password: string): Observable<unknown> {
    return this.api.postRaw('/users/reset-password', { token, password });
  }

  loadProfile(): Observable<User> {
    return this.api.get<User>('/users/profile').pipe(tap(user => this.session.user.set(user)));
  }

  updateProfile(fields: ProfileUpdate, files: { profilePicture?: File | null; ID_document?: File[] } = {}): Observable<User> {
    const body = toFormData({ ...fields }, files);
    // the endpoint returns {}, so reload the profile afterwards
    return this.api.put<unknown>('/users/profile', body).pipe(switchMap(() => this.loadProfile()));
  }

  setLocation(location: { latitude: number; longitude: number; city?: string; country?: string }): Observable<unknown> {
    return this.api.post('/users/set-location', location);
  }

  logout(): void {
    const refreshToken = this.session.refreshToken;
    if (refreshToken) {
      this.api.post('/users/logout', { refreshToken }).subscribe({ error: () => undefined });
    }
    this.session.clear('/home');
  }

  private refreshing$: Observable<Tokens> | null = null;

  /** Refresh the access token once, even if many requests fail at the same time. */
  refresh(): Observable<Tokens> {
    if (this.refreshing$) return this.refreshing$;
    const isKitchen = this.session.isKitchen();
    const path = isKitchen ? '/kitchens/refresh-token' : '/users/refresh-token';
    this.refreshing$ = this.rawHttp
      .post<ApiResponse<Tokens>>(this.api.url(path), { refreshToken: this.session.refreshToken }, { headers: TUNNEL_HEADERS })
      .pipe(
        map(r => r.data),
        tap(tokens => this.session.updateTokens(tokens)),
        finalize(() => (this.refreshing$ = null)),
        shareReplay(1),
      );
    return this.refreshing$;
  }
}
