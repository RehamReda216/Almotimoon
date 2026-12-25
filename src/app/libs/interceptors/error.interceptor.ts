import { HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { toAppError } from '../utils/errors';

/** Normalises every HTTP failure into an AppError with an Arabic `message`. */
export const errorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(catchError(error => throwError(() => toAppError(error))));
