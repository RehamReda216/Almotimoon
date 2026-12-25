import { ApplicationConfig, importProvidersFrom, inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';
import { firstValueFrom } from 'rxjs';
import { routes } from './app.routes';
import { authInterceptor } from './libs/interceptors/auth.interceptor';
import { tunnelInterceptor } from './libs/interceptors/tunnel.interceptor';
import { errorInterceptor } from './libs/interceptors/error.interceptor';
import { AuthService } from './libs/services/api/auth.service';
import { KitchenPortalService } from './libs/services/api/kitchen-portal.service';
import { SessionService } from './libs/services/session.service';

/** Restore the signed-in profile before the first route renders. */
function restoreSession(): Promise<unknown> {
  const session = inject(SessionService);
  const auth = inject(AuthService);
  const kitchen = inject(KitchenPortalService);
  if (session.isUser()) return firstValueFrom(auth.loadProfile()).catch(() => session.clear());
  if (session.isKitchen()) return firstValueFrom(kitchen.loadProfile()).catch(() => session.clear());
  return Promise.resolve();
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),
    // authInterceptor must run inside errorInterceptor so it sees raw HttpErrorResponses
    provideHttpClient(withInterceptors([errorInterceptor, tunnelInterceptor, authInterceptor])),
    provideAnimations(),
    importProvidersFrom(
      ToastrModule.forRoot({
        timeOut: 3500,
        positionClass: 'toast-top-left',
        preventDuplicates: true,
        progressBar: true,
      }),
    ),
    provideAppInitializer(restoreSession),
  ],
};
