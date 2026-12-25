import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/api/auth.service';
import { SessionService } from '../services/session.service';

const PUBLIC_AUTH_PATHS = ['/login', '/register', '/refresh-token', '/forgot-password', '/reset-password', '/auth/exchange'];

function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

/**
 * Adds the bearer token to API calls. On 401 TOKEN_EXPIRED it refreshes once
 * (shared across parallel requests) and retries; if refresh fails the session ends.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl) || PUBLIC_AUTH_PATHS.some(p => req.url.includes(p))) {
    return next(req);
  }
  const session = inject(SessionService);
  const auth = inject(AuthService);

  return next(withToken(req, session.accessToken)).pipe(
    catchError((error: unknown) => {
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
