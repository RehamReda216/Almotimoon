import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { Kitchen, Meal } from '../../../../../libs/models/api.models';
import { KitchensService, OrdersService } from '../../../../../libs/services/api/content.services';
import { SessionService } from '../../../../../libs/services/session.service';
import { TRUST_MARKS_TO_VERIFY } from '../../../../../libs/utils/labels';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import {
  AvatarComponent, ButtonComponent, DsEmptyStateComponent, IconComponent, SkeletonComponent, TextareaFieldComponent,
} from '../../../../../libs/ui/design';
import { ar, firstImage, mediaUrl } from '../../../../../libs/utils/format';
import { MEAL_FALLBACK_IMAGE } from '../../../../shared/components/meal-card/meal-card.component';
import { prepText, priceText, servingsText } from '../../../../shared/components/meal-card/meal-format';

@Component({
  selector: 'app-kitchen-details',
  standalone: true,
  imports: [RouterLink, FormsModule, IconComponent, ButtonComponent, AvatarComponent, SkeletonComponent, DsEmptyStateComponent, TextareaFieldComponent],
  templateUrl: './kitchen-details.component.html',
})
export class KitchenDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private kitchensService = inject(KitchensService);
  private ordersService = inject(OrdersService);
  private notify = inject(NotifyService);
  private destroyRef = inject(DestroyRef);
  session = inject(SessionService);
  protected readonly marksToVerify = TRUST_MARKS_TO_VERIFY;

  kitchen = signal<Kitchen | null>(null);
  meals = signal<Meal[]>([]);
  loading = signal(true);
  notFound = signal(false);
  submitting = signal(false);
  /** mealId → quantity */
  cart = signal<Record<string, number>>({});
  instructions = '';

  cartLines = computed(() => {
    const cart = this.cart();
    return this.meals()
      .filter(m => (cart[m._id] ?? 0) > 0)
      .map(m => ({ meal: m, quantity: cart[m._id], subtotal: (m.price || 0) * cart[m._id] }));
  });
  totalItems = computed(() => this.cartLines().reduce((s, l) => s + l.quantity, 0));
  total = computed(() => priceText(this.cartLines().reduce((s, l) => s + l.subtotal, 0)));
  readonly priceText = priceText;
  readonly servingsText = servingsText;
  readonly prepText = prepText;

  name(x: { name_ar?: string; name_en?: string } | null | undefined): string {
    return x ? ar(x.name_ar, x.name_en) : '';
  }
  mealImage(m: Meal): string {
    return firstImage(m.attachments, MEAL_FALLBACK_IMAGE);
  }
  media(ref: Kitchen['coverImage']): string | null {
    return ref?.url ? mediaUrl(ref) : null;
  }
  place(k: Kitchen): string {
    return [k.location?.address, k.location?.city].filter(Boolean).join(' - ');
  }
  mapsUrl(k: Kitchen): string {
    const l = k.location;
    if (l?.latitude != null && l?.longitude != null) return `https://www.google.com/maps/search/?api=1&query=${l.latitude},${l.longitude}`;
    const text = [l?.address, l?.city, l?.country].filter(Boolean).join(', ');
    return text ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}` : '';
  }

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const id = params.get('id');
      if (id) this.load(id);
    });
  }

  private load(id: string): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.cart.set({});
    forkJoin({ kitchen: this.kitchensService.get(id), meals: this.kitchensService.meals(id, { limit: 50 }) }).subscribe({
      next: ({ kitchen, meals }) => {
        this.kitchen.set(kitchen);
        this.meals.set(meals.items);
        this.loading.set(false);
      },
      error: () => {
        this.notFound.set(true);
        this.loading.set(false);
      },
    });
  }

  maxFor(meal: Meal): number {
    return typeof meal.stock_quantity === 'number' ? Math.max(meal.stock_quantity, 0) : 500;
  }

  qty(meal: Meal): number {
    return this.cart()[meal._id] ?? 0;
  }

  step(meal: Meal, delta: number): void {
    const next = Math.min(Math.max(this.qty(meal) + delta, 0), this.maxFor(meal));
    this.cart.update(c => ({ ...c, [meal._id]: next }));
  }

  clear(): void {
    this.cart.set({});
  }

  submit(): void {
    const kitchen = this.kitchen();
    if (!kitchen || !this.totalItems() || this.submitting()) return;
    if (!this.session.isLoggedIn()) {
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    if (!this.session.isUser()) return;

    this.submitting.set(true);
    this.ordersService
      .create({
        kitchen_id: kitchen._id,
        items: this.cartLines().map(l => ({ meal_id: l.meal._id, quantity: l.quantity })),
        special_instructions: this.instructions.trim() || undefined,
      })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: order => {
          this.notify.success('تم إرسال طلبك للمطبخ، سنخبرك عند قبوله. جزاك الله خيراً');
          this.router.navigate(['/orders', order._id]);
        },
        error: err => this.notify.error(err),
      });
  }
}
