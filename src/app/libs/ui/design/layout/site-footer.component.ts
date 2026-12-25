import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { SettingsService } from '../../../services/api/community.services';
import { DS_ASSETS, SITE_SLOGAN } from '../assets';

interface FooterLink {
  label: string;
  path?: string;
  href?: string;
}

/**
 * Public site footer (kit-footer). Desktop ≥1024: brand gradient, logo pill + slogan | link columns | social column.
 * Tablet/mobile: solid #37624D, heart mark + "مطْعِمُون", centred slogan and links, divider and social row.
 *   <app-site-footer />
 * WhatsApp / contact links come from GET /settings/public (whatsapp_url, support_email); override with inputs.
 */
@Component({
  selector: 'app-site-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  host: { class: 'block' },
  template: `
    <footer class="bg-primary-700 px-4 pb-8 pt-8 text-white md:px-8 md:pb-[18px] md:pt-[18px] lg:bg-brand lg:px-0 lg:pb-[18px] lg:pt-6">
      <!-- desktop -->
      <div class="hidden min-h-[387px] items-center justify-center gap-[98px] lg:flex">
        <a routerLink="/home" class="flex h-[94px] w-[289px] items-center justify-center rounded-[38px] bg-page" aria-label="مطعمون - الصفحة الرئيسية">
          <img [src]="assets.logo" alt="مطعمون" class="h-[72px] w-auto" />
        </a>
        <div class="flex w-[400px] flex-col items-start gap-[34px] px-10">
          <p class="w-full text-right text-[24px] font-bold leading-[29px] text-white">{{ slogan }}</p>
          <nav aria-label="روابط التذييل" class="grid w-full grid-flow-col grid-rows-3 justify-start gap-x-5 gap-y-4 px-2.5 text-right text-[16px] font-normal leading-[19px] text-[#EFF6F2]">
            @for (l of links(); track l.label) {
              @if (l.path) { <a [routerLink]="l.path" class="hover:text-white hover:underline">{{ l.label }}</a> }
              @else { <a [href]="l.href" target="_blank" rel="noopener" class="hover:text-white hover:underline">{{ l.label }}</a> }
            }
          </nav>
        </div>
        <ul class="flex flex-col gap-6" aria-label="تابعنا">
          @for (s of social(); track s.label) {
            <li><a [href]="s.href" target="_blank" rel="noopener" [attr.aria-label]="s.label" class="block transition hover:opacity-80"><img [src]="s.icon" alt="" class="h-[45px] w-[45px]" /></a></li>
          }
        </ul>
      </div>

      <!-- tablet / mobile -->
      <div class="mx-auto flex max-w-[770px] flex-col lg:hidden">
        <a routerLink="/home" class="flex items-center gap-3 self-start" aria-label="مطعمون - الصفحة الرئيسية">
          <img [src]="assets.heartLogo" alt="" class="h-[60px] w-[60px]" />
          <span class="text-[40px] font-bold leading-[60px] text-primary-100 md:text-[48px] md:leading-[72px]">مطْعِمُون</span>
        </a>
        <p class="pt-8 text-center text-[20px] font-bold leading-8 text-white md:text-subtitle">{{ slogan }}</p>
        <nav aria-label="روابط التذييل" class="mx-auto grid grid-flow-col grid-rows-3 gap-x-10 gap-y-3 pt-5 text-[14px] leading-5 text-[#EFF6F2]">
          @for (l of links(); track l.label) {
            @if (l.path) { <a [routerLink]="l.path" class="hover:underline">{{ l.label }}</a> }
            @else { <a [href]="l.href" target="_blank" rel="noopener" class="hover:underline">{{ l.label }}</a> }
          }
        </nav>
        <div class="mt-8 h-px bg-white"></div>
        <ul class="flex flex-row-reverse items-center justify-center gap-[50px] pt-6" aria-label="تابعنا">
          @for (s of social(); track s.label) {
            <li><a [href]="s.href" target="_blank" rel="noopener" [attr.aria-label]="s.label" class="block hover:opacity-80"><img [src]="s.icon" alt="" class="h-9 w-9" /></a></li>
          }
        </ul>
      </div>
    </footer>
  `,
})
export class SiteFooterComponent {
  private settings = toSignal(inject(SettingsService).public().pipe(catchError(() => of(null))), { initialValue: null });
  readonly assets = DS_ASSETS;
  readonly slogan = SITE_SLOGAN;

  facebookUrl = input('https://www.facebook.com/');
  twitterUrl = input('https://x.com/');
  whatsappUrl = input<string | null>(null);
  /** Route for "سياسة الخصوصية" (no page exists yet). */
  privacyPath = input('/privacy');

  links = computed<FooterLink[]>(() => {
    const s = this.settings();
    const contact = s?.support_email ? `mailto:${s.support_email}` : s?.whatsapp_url || this.whatsappUrl() || 'mailto:info@mutimoon.com';
    // grid-flow-col + 3 rows → first column (right) = الرئيسية/التجمعات/الوجبات
    return [
      { label: 'الرئيسية', path: '/home' },
      { label: 'التجمعات', path: '/meetups' },
      { label: 'الوجبات', path: '/meals' },
      { label: 'المدونة', path: '/blogs' },
      { label: 'سياسة الخصوصية', path: this.privacyPath() },
      { label: 'تواصل معنا', href: contact },
    ];
  });

  social = computed(() => [
    { label: 'فيسبوك', href: this.facebookUrl(), icon: DS_ASSETS.social.facebook },
    { label: 'واتساب', href: this.whatsappUrl() || this.settings()?.whatsapp_url || 'https://wa.me/', icon: DS_ASSETS.social.whatsapp },
    { label: 'تويتر', href: this.twitterUrl(), icon: DS_ASSETS.social.twitter },
  ]);
}
