import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonComponent, DS_ASSETS } from '../../../libs/ui/design';
import { StatusPageComponent } from '../status-page/status-page.component';

@Component({
  selector: 'app-notfound',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent, StatusPageComponent],
  template: `
    <app-status-page code="404" title="الصفحة غير موجودة" text="ربما تم نقل الصفحة أو أن الرابط غير صحيح." [image]="image">
      <a appBtn routerLink="/home" class="sm:!w-[220px]">العودة للرئيسية</a>
      <a appBtn="secondary" routerLink="/meetups" class="sm:!w-[220px]">تصفح التجمعات</a>
    </app-status-page>
  `,
})
export class NotfoundComponent {
  readonly image = DS_ASSETS.illustrations.charityBox;
}
