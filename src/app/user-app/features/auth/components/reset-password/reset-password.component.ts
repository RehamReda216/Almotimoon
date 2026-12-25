import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../../libs/services/api/auth.service';
import { KitchenPortalService } from '../../../../../libs/services/api/kitchen-portal.service';
import { ButtonComponent } from '../../../../../libs/ui/design';
import { AppError } from '../../../../../libs/utils/errors';
import { AuthHeadingComponent, AuthStatusDialogComponent } from '../../shared/auth-ui.components';
import { isOffline, isUnexpected } from '../../shared/auth-utils';
import { KITCHEN_PASSWORD_RULES, NewPasswordFormComponent } from '../../shared/new-password-form.component';
import { PASSWORD_RULES } from '../../../../../libs/ui/design';
import { AuthShellComponent } from '../auth-shell/auth-shell.component';

/**
 * New password from an e-mailed link (?token=…). Kitchens still reset through a link (?type=kitchen);
 * volunteers use the OTP flow in /auth/forgot-password, so a volunteer without a token is sent there.
 */
@Component({
  selector: 'app-reset-password',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent, AuthShellComponent, AuthHeadingComponent, AuthStatusDialogComponent, NewPasswordFormComponent],
  template: `
    <app-auth-shell look="flow">
      <div class="mx-auto w-full lg:max-w-[500px]">
        @if (token) {
          <app-new-password-form [showBack]="false" [rules]="rules" [loading]="loading()" [error]="error()" (save)="save($event)" />
        } @else {
          <app-auth-heading badge="lock" align="center-lg" title="الرابط غير صالح" text="انتهت صلاحية رابط إعادة التعيين أو أنه غير مكتمل. اطلب رابطاً جديداً." />
          <a appBtn="auth" block routerLink="/auth/forgot-password" [queryParams]="{ type: 'kitchen' }" class="!min-h-[49px] !rounded-[11px] !text-[16px]">طلب رابط جديد</a>
        }
      </div>
    </app-auth-shell>

    <app-auth-status-dialog [open]="doneOpen()" kind="success" title="تم تحديث كلمة المرور"
      message="يمكنك الآن تسجيل الدخول إلى حسابك باستخدام كلمة المرور الجديدة." actionText="العودة لتسجيل الدخول"
      (action)="go(loginUrl)" (secondary)="go('/home')" (openChange)="!$event && go(loginUrl)" />

    <app-auth-status-dialog [(open)]="statusOpen" [kind]="statusKind()"
      [title]="statusKind() === 'offline' ? 'لا يوجد اتصال بالإنترنت' : 'عذراً، حدث خطأ'"
      [message]="statusKind() === 'offline' ? 'يرجى التحقق من اتصال الشبكة لديك والمحاولة مرة أخرى.' : 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.'"
      actionText="إعادة المحاولة" (action)="retry()" (secondary)="go('/home')" />
  `,
})
export class ResetPasswordComponent implements OnInit {
  private auth = inject(AuthService);
  private portal = inject(KitchenPortalService);
  private router = inject(Router);
  private params = inject(ActivatedRoute).snapshot.queryParamMap;

  readonly token = this.params.get('token') ?? '';
  readonly isKitchen = this.params.get('type') === 'kitchen';
  readonly rules = this.isKitchen ? KITCHEN_PASSWORD_RULES : PASSWORD_RULES;
  readonly loginUrl = this.isKitchen ? '/auth/kitchen/login' : '/auth/login';
  loading = signal(false);
  error = signal<string | null>(null);
  doneOpen = signal(false);
  statusOpen = signal(false);
  statusKind = signal<'error' | 'offline'>('error');
  private lastPassword = '';

  ngOnInit(): void {
    if (!this.token && !this.isKitchen) this.router.navigateByUrl('/auth/forgot-password', { replaceUrl: true });
  }

  save(password: string): void {
    this.lastPassword = password;
    this.error.set(null);
    this.loading.set(true);
    (this.isKitchen ? this.portal.resetPassword(this.token, password) : this.auth.resetPassword(this.token, password))
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => this.doneOpen.set(true),
        error: (e: AppError) => {
          if (isOffline(e) || isUnexpected(e)) {
            this.statusKind.set(isOffline(e) ? 'offline' : 'error');
            this.statusOpen.set(true);
          } else {
            this.error.set(e.message);
          }
        },
      });
  }

  retry(): void {
    this.statusOpen.set(false);
    this.save(this.lastPassword);
  }

  go(url: string): void {
    this.doneOpen.set(false);
    this.statusOpen.set(false);
    this.router.navigateByUrl(url);
  }
}
