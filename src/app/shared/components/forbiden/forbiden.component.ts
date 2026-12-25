import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionService } from '../../../libs/services/session.service';
import { ButtonComponent, DS_ASSETS } from '../../../libs/ui/design';
import { StatusPageComponent } from '../status-page/status-page.component';

@Component({
  selector: 'app-forbiden',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent, StatusPageComponent],
  template: `
    <app-status-page code="403" title="غير مسموح بالوصول" [text]="text()" [image]="image">
      <a appBtn routerLink="/home" class="sm:!w-[220px]">العودة للرئيسية</a>
      @if (!session.isLoggedIn()) {
        <a appBtn="secondary" routerLink="/auth/login" class="sm:!w-[220px]">تسجيل الدخول</a>
      }
    </app-status-page>
  `,
})
export class ForbidenComponent {
  readonly session = inject(SessionService);
  readonly image = DS_ASSETS.illustrations.volunteerHands;
  readonly text = computed(() => (this.session.isLoggedIn() ? 'ليست لديك صلاحية لفتح هذه الصفحة.' : 'سجّل الدخول بحساب لديه صلاحية لفتح هذه الصفحة.'));
}
