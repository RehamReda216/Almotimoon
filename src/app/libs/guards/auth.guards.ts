import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role } from '../models/api.models';
import { SessionService } from '../services/session.service';

/** Signed in as a volunteer / staff user. */
export const userGuard: CanActivateFn = (_route, state) => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (session.isUser()) return true;
  if (session.isKitchen()) return router.createUrlTree(['/kitchen']);
  return router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });
};

/** Signed in as a user having one of the given roles. Usage: canActivate: [roleGuard('admin')] */
export function roleGuard(...roles: Role[]): CanActivateFn {
  return (route, state) => {
    const session = inject(SessionService);
    const router = inject(Router);
    if (!session.isUser()) return router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });
    return session.hasRole(...roles) ? true : router.createUrlTree(['/forbidden']);
  };
}

/** Signed in as a kitchen. */
export const kitchenGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (session.isKitchen()) return true;
  return router.createUrlTree(['/auth/kitchen/login']);
};

/** Only for visitors who are NOT signed in (login/register pages). */
export const guestGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (!session.isLoggedIn()) return true;
  return router.createUrlTree([session.isKitchen() ? '/kitchen' : '/profile']);
};
