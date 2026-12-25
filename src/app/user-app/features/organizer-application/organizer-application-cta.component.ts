import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { OrganizerApplication } from '../../../libs/models/api.models';
import { OrganizerApplicationsService } from '../../../libs/services/api/community.services';
import { SessionService } from '../../../libs/services/session.service';
import { ButtonComponent } from '../../../libs/ui/design';
import { OrgApplicationFormComponent } from './application-form-dialog.component';
import { OrgApplicationStatusComponent } from './application-status-dialog.component';
import { OrgConditionsDialogComponent } from './conditions-dialog.component';

/** Query param that re-opens the flow after a guest signs in (`/home?apply=1`). */
export const APPLY_QUERY_PARAM = 'apply';

type CtaMode = 'apply' | 'workspace' | 'hidden';

/**
 * "اعرف شروط منظم التجمعات" button + the whole "become an organizer" flow:
 * conditions modal → application form → status card (pending with the real reference, interview, approved, rejected).
 *  - guests are sent to login and come back to `/home?apply=1`, which re-opens the flow;
 *  - users with an application see its status instead of the form;
 *  - organizers and admins get a link to their workspace; content creators and kitchens see nothing.
 */
@Component({
  selector: 'app-organizer-application-cta',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent, OrgConditionsDialogComponent, OrgApplicationFormComponent, OrgApplicationStatusComponent],
  host: { class: 'contents' },
  // Figma secondary btn: 276×68 (two lines) on desktop/tablet, 346×44 full width on mobile.
  template: `
    @switch (mode()) {
      @case ('workspace') {
        <a appBtn="secondary" routerLink="/organizer" class="!h-auto w-full !whitespace-normal !min-h-11 md:w-[276px] md:!min-h-[68px]">الانتقال إلى مساحة المنظم</a>
      }
      @case ('apply') {
        <button appBtn="secondary" type="button" class="!h-auto w-full !whitespace-normal !min-h-11 md:w-[276px] md:!min-h-[68px]" [loading]="pendingStart()" (click)="start()">{{ label() }}</button>
      }
    }

    <app-org-conditions-dialog [(open)]="conditionsOpen" (accepted)="formOpen.set(true)" />
    <app-org-application-form [(open)]="formOpen" (submitted)="onSubmitted($event)" (conflict)="onConflict()" />
    <app-org-application-status [(open)]="statusOpen" [application]="application()" (reapply)="reapply()" />
  `,
})
export class OrganizerApplicationCtaComponent implements OnInit {
  private session = inject(SessionService);
  private applications = inject(OrganizerApplicationsService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);

  conditionsOpen = signal(false);
  formOpen = signal(false);
  statusOpen = signal(false);

  application = signal<OrganizerApplication | null>(null);
  /** null until GET /organizer-applications/mine answers (for applicants only). */
  loaded = signal(false);
  /** Click arrived before "mine" answered: start as soon as it does. */
  pendingStart = signal(false);

  mode = computed<CtaMode>(() => {
    if (this.session.isKitchen()) return 'hidden';
    if (!this.session.isUser()) return 'apply';
    const role = this.session.role();
    if (role === 'campaignOwner' || role === 'admin') return 'workspace';
    if (role === 'contentCreator') return 'hidden';
    return 'apply';
  });
  /** normal / verified users may apply (backend: requireVolunteer). */
  private canApply = computed(() => this.session.isUser() && this.mode() === 'apply');

  label = computed(() => {
    const app = this.application();
    return app && app.status !== 'rejected' ? 'متابعة طلب الانضمام' : 'اعرف شروط منظم التجمعات';
  });

  constructor() {
    // (re)load my application whenever the signed-in applicant changes
    effect(() => {
      const id = this.session.userId();
      const can = this.canApply();
      untracked(() => {
        this.application.set(null);
        this.loaded.set(false);
        if (id && can) this.loadMine();
      });
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(q => {
      if (q.get(APPLY_QUERY_PARAM) !== '1') return;
      // drop the flag so a refresh doesn't re-open the flow
      this.router.navigate([], { relativeTo: this.route, queryParams: { [APPLY_QUERY_PARAM]: null }, queryParamsHandling: 'merge', replaceUrl: true });
      if (this.canApply()) this.start();
    });
  }

  private loadMine(): void {
    this.applications.mine().subscribe({
      next: app => this.finishLoad(app),
      error: () => this.finishLoad(null),
    });
  }

  private finishLoad(app: OrganizerApplication | null): void {
    this.application.set(app);
    this.loaded.set(true);
    if (this.pendingStart()) {
      this.pendingStart.set(false);
      this.start();
    }
  }

  start(): void {
    if (!this.session.isUser()) {
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl: `/home?${APPLY_QUERY_PARAM}=1` } });
      return;
    }
    if (!this.canApply()) return;
    if (!this.loaded()) {
      this.pendingStart.set(true);
      return;
    }
    const app = this.application();
    // any previous application: show its status first (rejected ones offer "تقديم طلب جديد" there)
    if (app) {
      this.statusOpen.set(true);
    } else {
      this.conditionsOpen.set(true);
    }
  }

  onSubmitted(app: OrganizerApplication): void {
    this.application.set(app);
    this.statusOpen.set(true);
  }

  /** 409: an open application already exists (e.g. sent from another tab) → show it. */
  onConflict(): void {
    this.applications.mine().subscribe({
      next: app => {
        this.application.set(app);
        if (app) this.statusOpen.set(true);
      },
    });
  }

  reapply(): void {
    this.statusOpen.set(false);
    this.conditionsOpen.set(true);
  }
}
