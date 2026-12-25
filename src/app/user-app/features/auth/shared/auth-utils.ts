import { DestroyRef, Signal, inject, signal } from '@angular/core';
import { AppError } from '../../../../libs/utils/errors';

/** "ahmed@gmail.com" → "a***@gmail.com" (otp screens). */
export function maskEmail(email: string | null | undefined): string {
  const v = (email ?? '').trim();
  const at = v.indexOf('@');
  if (at < 1) return v;
  return `${v[0]}***${v.slice(at)}`;
}

/** "00:55" for the resend countdown. */
export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** True when the request never reached the server (status 0 or the browser is offline). */
export function isOffline(err: unknown): boolean {
  const e = err as Partial<AppError> | null;
  return (typeof navigator !== 'undefined' && navigator.onLine === false) || e?.status === 0;
}

/** Server-side failure we can't explain to the user (signup-sec1). */
export function isUnexpected(err: unknown): boolean {
  const s = (err as Partial<AppError> | null)?.status ?? 0;
  return s >= 500;
}

/** Signal that follows a media query (e.g. the Figma desktop breakpoint ≥ 1024px). */
export function mediaSignal(query: string): Signal<boolean> {
  const mql = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query) : null;
  const s = signal(mql?.matches ?? true);
  if (mql) {
    const fn = (e: MediaQueryListEvent) => s.set(e.matches);
    mql.addEventListener('change', fn);
    inject(DestroyRef).onDestroy(() => mql.removeEventListener('change', fn));
  }
  return s.asReadonly();
}

export const DESKTOP_QUERY = '(min-width: 1024px)';

/** Remembered e-mail for "تذكرني" (the session itself is always persisted by SessionService). */
export const REMEMBER_KEY = 'almutimoon.remember_email';

export const AUTH_IMG = {
  google: 'assets/design/auth/google.svg',
  lockBadge: 'assets/design/auth/lock-badge.svg',
  warning: 'assets/design/auth/warning.svg',
  noWifi: 'assets/design/auth/no-wifi.svg',
  sources: {
    facebook: 'assets/design/auth/src-facebook.svg',
    instagram: 'assets/design/auth/src-instagram.svg',
    friend: 'assets/design/auth/src-friend.svg',
    other: 'assets/design/auth/src-other.svg',
  },
} as const;
