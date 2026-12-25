import { Injectable, inject } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { toAppError } from '../utils/errors';

/** Arabic toasts. notify.error(err) accepts an AppError, HttpErrorResponse or string. */
@Injectable({ providedIn: 'root' })
export class NotifyService {
  private toastr = inject(ToastrService);

  success(message: string): void {
    this.toastr.success(message, 'تم');
  }

  info(message: string): void {
    this.toastr.info(message, 'معلومة');
  }

  error(error: unknown, fallback = 'حدث خطأ غير متوقع'): void {
    const message = typeof error === 'string' ? error : toAppError(error).message || fallback;
    this.toastr.error(message, 'خطأ');
  }
}
