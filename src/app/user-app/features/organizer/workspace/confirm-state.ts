import { signal } from '@angular/core';
import { Observable } from 'rxjs';
import { OrgConfirmVariant } from '../dialogs/org-confirm-dialog.component';

export interface OrgConfirmConfig {
  variant: OrgConfirmVariant;
  title: string;
  message: string;
  description?: string;
  confirmText: string;
  cancelText?: string;
}

/**
 * State holder for one <app-org-confirm-dialog> per page: ask(config, action) opens it, runs the action
 * with the busy spinner on confirm, and closes it when the action completes (or keeps it open on error).
 */
export class OrgConfirmState {
  readonly open = signal(false);
  readonly busy = signal(false);
  readonly config = signal<OrgConfirmConfig>({ variant: 'danger', title: '', message: '', confirmText: 'تأكيد' });
  private action: (() => Observable<unknown>) | null = null;
  private done: ((ok: boolean) => void) | null = null;

  ask(config: OrgConfirmConfig, action: () => Observable<unknown>, done?: (ok: boolean) => void): void {
    this.config.set({ cancelText: 'تراجع', ...config });
    this.action = action;
    this.done = done ?? null;
    this.busy.set(false);
    this.open.set(true);
  }

  confirm(): void {
    if (!this.action || this.busy()) return;
    this.busy.set(true);
    this.action().subscribe({
      next: () => undefined,
      complete: () => {
        this.busy.set(false);
        this.open.set(false);
        this.done?.(true);
      },
      error: () => {
        this.busy.set(false);
        this.done?.(false);
      },
    });
  }
}
