import { NgClass } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../../../libs/services/api/auth.service';
import { KitchenPortalService } from '../../../../libs/services/api/kitchen-portal.service';
import { SessionService } from '../../../../libs/services/session.service';
import { MediaPipe } from '../../../../libs/utils/format';
import { ROLE_LABELS } from '../../../../libs/utils/labels';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, NgClass, ButtonComponent, MediaPipe],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  session = inject(SessionService);
  private auth = inject(AuthService);
  private kitchenPortal = inject(KitchenPortalService);

  isOpened = false;
  menuOpen = false;

  displayName = computed(() =>
    this.session.isKitchen()
      ? this.session.kitchen()?.name_ar || this.session.kitchen()?.name_en || 'المطبخ'
      : this.session.user()?.name ?? '',
  );
  roleLabel = computed(() => {
    const role = this.session.role();
    return role ? ROLE_LABELS[role] : this.session.isKitchen() ? 'حساب مطبخ' : '';
  });
  avatar = computed(() => (this.session.isKitchen() ? this.session.kitchen()?.profilePicture : this.session.user()?.profilePicture));

  constructor() {
    inject(Router).events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => {
      this.isOpened = false;
      this.menuOpen = false;
    });
  }

  applyNavToggle(): void {
    this.isOpened = !this.isOpened;
  }

  logout(): void {
    if (this.session.isKitchen()) this.kitchenPortal.logout();
    else this.auth.logout();
  }
}
