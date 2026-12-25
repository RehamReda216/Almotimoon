import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { AuthService } from '../../../../../libs/services/api/auth.service';
import { ButtonComponent } from '../../../../../libs/ui/design';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import { AuthHeadingComponent } from '../../shared/auth-ui.components';
import { AuthShellComponent } from '../auth-shell/auth-shell.component';

/**
 * Google / Facebook land here with ?code=<one-time code> (valid 60s).
 * The code is exchanged for tokens via POST /api/users/auth/exchange.
 */
@Component({
  selector: 'app-oauth-callback',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent, AuthShellComponent, AuthHeadingComponent],
  template: `
    <app-auth-shell look="flow">
      <div class="mx-auto w-full lg:max-w-[500px]" aria-live="polite">
        @if (failed()) {
          <app-auth-heading badge="lock" align="center-lg" eyebrow="تسجيل الدخول" title="تعذر إكمال تسجيل الدخول" text="حدث خطأ أثناء تسجيل الدخول باستخدام Google. حاول مرة أخرى." />
          <a appBtn="auth" block routerLink="/auth/login" class="!min-h-[49px] !rounded-[11px] !text-[16px]">العودة لتسجيل الدخول</a>
        } @else {
          <app-auth-heading badge="lock" align="center-lg" eyebrow="تسجيل الدخول" title="جاري إكمال تسجيل الدخول..." text="لحظات ونأخذك إلى حسابك." />
          <div class="flex justify-center lg:justify-center" role="status" aria-label="جاري التحميل">
            <span class="h-9 w-9 animate-spin rounded-full border-[3px] border-primary-100 border-t-primary-700"></span>
          </div>
        }
      </div>
    </app-auth-shell>
  `,
})
export class OauthCallbackComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private notify = inject(NotifyService);
  failed = signal(false);

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const code = params.get('code');
    if (!code || params.get('error')) {
      this.failed.set(true);
      return;
    }
    this.auth
      .exchangeOAuthCode(code)
      .pipe(switchMap(() => this.auth.loadProfile()))
      .subscribe({
        next: user => {
          this.notify.success(`أهلاً ${user.name}`);
          this.router.navigateByUrl(user.phone_number ? '/profile' : '/profile?complete=1', { replaceUrl: true });
        },
        error: () => this.failed.set(true),
      });
  }
}
