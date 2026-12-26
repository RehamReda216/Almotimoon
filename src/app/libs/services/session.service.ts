import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { jwtDecode } from 'jwt-decode';
import { Kitchen, Role, Tokens, User } from '../models/api.models';

export type SessionType = 'user' | 'kitchen';

interface StoredSession {
  type: SessionType;
  accessToken: string;
  refreshToken: string;
}

interface JwtPayload {
  id: string;
  role?: Role;
  type?: 'kitchen';
  exp?: number;
}

const STORAGE_KEY = 'almutimoon.session';

/**
 * Single source of truth for who is signed in.
 * A browser holds either a volunteer/staff session (type "user") or a kitchen session.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private router = inject(Router);

  private readonly session = signal<StoredSession | null>(this.read());
  /** Profile of the signed-in user (loaded by AuthService.loadProfile). */
  readonly user = signal<User | null>(null);
  /** Profile of the signed-in kitchen (loaded by KitchenAuthService.loadProfile). */
  readonly kitchen = signal<Kitchen | null>(null);

  readonly type = computed(() => this.session()?.type ?? null);
  readonly isLoggedIn = computed(() => !!this.session());
  readonly isUser = computed(() => this.type() === 'user');
  readonly isKitchen = computed(() => this.type() === 'kitchen');

  private readonly payload = computed<JwtPayload | null>(() => {
    const token = this.session()?.accessToken;
    if (!token) return null;
    try {
      return jwtDecode<JwtPayload>(token);
    } catch {
      return null;
    }
  });

  readonly userId = computed(() => this.payload()?.id ?? null);
  /** Role from the profile when loaded (fresh), else from the token. */
  readonly role = computed<Role | null>(() => (this.isUser() ? this.user()?.role ?? this.payload()?.role ?? null : null));
  readonly isAdmin = computed(() => this.role() === 'admin');
  /** Meal orders: verified volunteers, campaign owners and admins. New ("normal") volunteers must earn 4 trust marks first. */
  readonly mustVerifyToOrder = computed(() => this.isUser() && this.role() === 'normal');
  /** trust marks collected so far (profile, when loaded) */
  readonly trustMarks = computed(() => this.user()?.trustMarks ?? 0);

  hasRole(...roles: Role[]): boolean {
    const role = this.role();
    return !!role && roles.includes(role);
  }

  get accessToken(): string | null {
    return this.session()?.accessToken ?? null;
  }

  get refreshToken(): string | null {
    return this.session()?.refreshToken ?? null;
  }

  start(type: SessionType, tokens: Tokens): void {
    const value: StoredSession = { type, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken };
    this.write(value);
    this.session.set(value);
    if (type === 'user') this.kitchen.set(null);
    else this.user.set(null);
  }

  updateTokens(tokens: Tokens): void {
    const current = this.session();
    if (!current) return;
    this.start(current.type, tokens);
  }

  clear(redirectTo: string | null = null): void {
    localStorage.removeItem(STORAGE_KEY);
    this.session.set(null);
    this.user.set(null);
    this.kitchen.set(null);
    if (redirectTo) this.router.navigateByUrl(redirectTo);
  }

  private read(): StoredSession | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StoredSession;
      return parsed?.accessToken && parsed?.refreshToken && parsed?.type ? parsed : null;
    } catch {
      return null;
    }
  }

  private write(value: StoredSession): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  }
}
