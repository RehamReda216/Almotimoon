import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { AuthService } from '../../../../../libs/services/api/auth.service';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import { LoaderComponent } from '../../../../../libs/ui/ui.components';
import { AuthShellComponent } from '../auth-shell/auth-shell.component';

/**
 * Google / Facebook land here with ?code=<one-time code> (valid 60s).
 * The code is exchanged for tokens via POST /api/users/auth/exchange.
 */
@Component({
  selector: 'app-oauth-callback',
  standalone: true,
  imports: [RouterLink, LoaderComponent, AuthShellComponent],
  template: `
    <app-auth-shell heading="تسجيل الدخول">
      @if (failed()) {
        <p class="rounded-2xl bg-red-50 border border-red-200 p-4 text-red-700">تعذر إكمال تسجيل الدخول. حاول مرة أخرى.</p>
        <a routerLink="/auth/login" class="block mt-4 text-center font-bold hover:underline">العودة لتسجيل الدخول</a>
      } @else {
        <app-loader />
        <p class="text-center">جاري إكمال تسجيل الدخول...</p>
      }
    </app-auth-shell>`,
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
