import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/api/auth.service';
import { SessionService } from '../services/session.service';
import { NotifyService } from '../ui/notify.service';

const PUBLIC_AUTH_PATHS = ['/login', '/register', '/refresh-token', '/forgot-password', '/reset-password', '/auth/exchange'];

function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

/** The account's role changed (e.g. promoted to verified): the server ended every session. */
function isSessionRevoked(error: unknown): boolean {
  if (!(error instanceof HttpErrorResponse) || error.status !== 401) return false;
  const body = error.error as { code?: string; data?: { code?: string } } | null;
  return body?.code === 'SESSION_REVOKED' || body?.data?.code === 'SESSION_REVOKED';
}

let revokedNoticeShown = false;

/**
 * Adds the bearer token to API calls. On 401 TOKEN_EXPIRED it refreshes once
 * (shared across parallel requests) and retries; if refresh fails the session ends.
 * On 401 SESSION_REVOKED (role changed) it signs out and asks the user to sign in again.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl) || PUBLIC_AUTH_PATHS.some(p => req.url.includes(p))) {
    return next(req);
  }
  const session = inject(SessionService);
  const auth = inject(AuthService);
  const router = inject(Router);
  const notify = inject(NotifyService);

  return next(withToken(req, session.accessToken)).pipe(
    catchError((error: unknown) => {
      if (isSessionRevoked(error)) {
        if (session.isLoggedIn()) {
          const returnUrl = router.url.startsWith('/auth') ? undefined : router.url;
          session.clear();
          router.navigate(['/auth/login'], { queryParams: returnUrl ? { returnUrl } : {} });
          if (!revokedNoticeShown) {
            revokedNoticeShown = true;
            notify.info('تم تحديث صلاحيات حسابك. سجّل الدخول من جديد لتفعيلها.');
            setTimeout(() => (revokedNoticeShown = false), 5000);
          }
        }
        return throwError(() => error);
      }
      const expired = error instanceof HttpErrorResponse && error.status === 401 && session.refreshToken;
      if (!expired) return throwError(() => error);

      return auth.refresh().pipe(
        catchError(refreshError => {
          session.clear('/auth/login');
          return throwError(() => refreshError);
        }),
        switchMap(tokens => next(withToken(req, tokens.accessToken))),
      );
    }),
  );
};
