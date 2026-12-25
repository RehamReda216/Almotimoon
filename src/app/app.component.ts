import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { initFlowbite } from 'flowbite';
import * as AOS from 'aos';
import { ConfirmHostComponent } from './libs/ui/confirm.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ConfirmHostComponent],
  template: `<router-outlet /><app-confirm-host />`,
})
export class AppComponent implements OnInit {
  ngOnInit(): void {
    initFlowbite();
    AOS.init({ duration: 1000, once: true });
  }
}
