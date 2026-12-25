import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-meetups-hero',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './meetups-hero.component.html',
  styleUrl: './meetups-hero.component.css',
})
export class MeetupsHeroComponent {
  @Input() title = '';
  @Input() p = '';
  @Input() btn = '';
  /** router link; when empty the button scrolls to `anchor` */
  @Input() link: string | null = null;
  @Input() anchor = '';

  scroll(): void {
    if (this.anchor) document.getElementById(this.anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
