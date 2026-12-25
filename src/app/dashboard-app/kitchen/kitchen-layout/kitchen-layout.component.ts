import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

// TODO(stub): replaced by the real implementation
@Component({
  selector: 'app-kitchen-layout',
  standalone: true,
  imports: [RouterOutlet],
  template: `<div class="p-10 text-center text-primary-700">لوحة المطبخ</div><router-outlet />`,
})
export class KitchenLayoutComponent {}
