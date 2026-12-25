import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { AuthProviders } from '../../../../../libs/models/api.models';
import { AuthService } from '../../../../../libs/services/api/auth.service';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import { ButtonComponent } from '../../../../shared/components/button/button.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ButtonComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);
  private notify = inject(NotifyService);

  isLoading = signal(false);
  showPassword = signal(false);
  providers = signal<AuthProviders>({ local: true, google: false, facebook: false });

  loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  ngOnInit(): void {
    this.auth.providers().subscribe(p => this.providers.set(p));
  }

  loginOperation(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    if (this.isLoading()) return;
    this.isLoading.set(true);
    const { email, password } = this.loginForm.getRawValue();

    this.auth
      .login(email.trim(), password)
      .pipe(
        switchMap(() => this.auth.loadProfile()),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: user => {
          this.notify.success(`أهلاً ${user.name}`);
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          this.router.navigateByUrl(returnUrl || (user.role === 'admin' ? '/admin' : '/profile'));
        },
        error: err => this.notify.error(err),
      });
  }

  oauth(provider: 'google' | 'facebook'): void {
    window.location.href = this.auth.oauthUrl(provider);
  }
}
