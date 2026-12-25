import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HomeAboutComponent } from '../components/home-about.component';
import { HomeHeroComponent } from '../components/home-hero.component';
import { HomeImpactComponent } from '../components/home-impact.component';
import { HomeMeetupsComponent } from '../components/home-meetups.component';

/**
 * Home (Figma home-guest / home-user / home-registered desktop, home-tablet, home-mobile).
 * Header + verse and footer come from UserLayout. The newest design has no meals carousel.
 * Sections are 40px apart on desktop/tablet (frame gap) and 32px on mobile.
 */
@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeHeroComponent, HomeAboutComponent, HomeImpactComponent, HomeMeetupsComponent],
  host: { class: 'block' },
  template: `
    <div class="flex flex-col gap-8 pb-8 pt-8 md:gap-10 md:pb-10 md:pt-10 lg:pt-14">
      <app-home-hero />
      <app-home-about />
      <app-home-impact />
      <app-home-meetups />
    </div>
  `,
})
export class HomeComponent {}
