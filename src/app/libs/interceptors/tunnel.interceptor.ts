import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

/** Free ngrok tunnels show a browser warning page unless this header is sent. */
export const TUNNEL_HEADERS: Record<string, string> = environment.apiUrl.includes('ngrok')
  ? { 'ngrok-skip-browser-warning': 'true' }
  : {};

export const tunnelInterceptor: HttpInterceptorFn = (req, next) =>
  Object.keys(TUNNEL_HEADERS).length && req.url.startsWith(environment.apiUrl)
    ? next(req.clone({ setHeaders: TUNNEL_HEADERS }))
    : next(req);
