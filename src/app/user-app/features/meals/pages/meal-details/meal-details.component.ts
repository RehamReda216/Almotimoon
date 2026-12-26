import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Kitchen, Meal, MediaRef } from '../../../../../libs/models/api.models';
import { MealsService, OrdersService } from '../../../../../libs/services/api/content.services';
import { SessionService } from '../../../../../libs/services/session.service';
import { TRUST_MARKS_TO_VERIFY } from '../../../../../libs/utils/labels';
import { NotifyService } from '../../../../../libs/ui/notify.service';
import {
  AvatarComponent, ButtonComponent, DsEmptyStateComponent, IconComponent, IconName, PillComponent, SkeletonComponent, TextareaFieldComponent,
} from '../../../../../libs/ui/design';
import { mediaUrl } from '../../../../../libs/utils/format';
import { MEAL_FALLBACK_IMAGE } from '../../../../shared/components/meal-card/meal-card.component';
import { durationText, mealName, mealPlace, priceText, servingsText } from '../../../../shared/components/meal-card/meal-format';

@Component({
  selector: 'app-meal-details',
  standalone: true,
  imports: [RouterLink, FormsModule, IconComponent, ButtonComponent, AvatarComponent, PillComponent, SkeletonComponent, DsEmptyStateComponent, TextareaFieldComponent],
  templateUrl: './meal-details.component.html',
})
export class MealDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private mealsService = inject(MealsService);
  private ordersService = inject(OrdersService);
  private notify = inject(NotifyService);
  private destroyRef = inject(DestroyRef);
  session = inject(SessionService);
  protected readonly marksToVerify = TRUST_MARKS_TO_VERIFY;

  meal = signal<Meal | null>(null);
  loading = signal(true);
  notFound = signal(false);
  submitting = signal(false);
  activeImage = signal<MediaRef | null>(null);

  quantity = signal(1);
  readonly fallback = MEAL_FALLBACK_IMAGE;
  instructions = '';

  kitchen = computed<Kitchen | null>(() => {
    const k = this.meal()?.kitchen_id;
    return k && typeof k === 'object' ? k : null;
  });
  images = computed(() => (this.meal()?.attachments ?? []).filter(a => !a.type || a.type === 'image' || a.type === 'video'));
  maxQuantity = computed(() => {
    const stock = this.meal()?.stock_quantity;
    return typeof stock === 'number' ? Math.max(stock, 0) : 500;
  });
  total = computed(() => priceText((this.meal()?.price ?? 0) * this.quantity()));
  name = computed(() => (this.meal() ? mealName(this.meal()!) : ''));
  rows = computed<{ icon: IconName; label: string; text: string }[]>(() => {
    const m = this.meal();
    if (!m) return [];
    return [
      { icon: 'info-location' as IconName, label: 'مكان الاستلام', text: mealPlace(m) },
      { icon: 'user' as IconName, label: 'عدد الأفراد', text: servingsText(m) },
      { icon: 'clock' as IconName, label: 'مدة التحضير', text: durationText(m.prepartion_time) },
      { icon: 'utensils' as IconName, label: 'المتاح', text: typeof m.stock_quantity === 'number' ? `${m.stock_quantity.toLocaleString('en-US')} وجبة` : '' },
    ].filter(r => !!r.text);
  });
  kitchenAvatar = computed(() => (this.kitchen()?.profilePicture ? mediaUrl(this.kitchen()!.profilePicture) : null));
  readonly priceText = priceText;
  available = computed(() => this.meal()?.is_available !== false && this.maxQuantity() > 0);

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const id = params.get('id');
      if (id) this.load(id);
    });
  }

  imageUrl(img: MediaRef | null): string {
    return img ? mediaUrl(img, MEAL_FALLBACK_IMAGE) : MEAL_FALLBACK_IMAGE;
  }

  kitchenName(): string {
    const k = this.kitchen();
    return k ? k.name_ar || k.name_en || '' : '';
  }

  private load(id: string): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.quantity.set(1);
    this.instructions = '';
    this.mealsService.get(id).subscribe({
      next: meal => {
        this.meal.set(meal);
        this.activeImage.set(this.images()[0] ?? null);
        this.loading.set(false);
      },
      error: () => {
        this.notFound.set(true);
        this.loading.set(false);
      },
    });
  }

  step(delta: number): void {
    const next = this.quantity() + delta;
    this.quantity.set(Math.min(Math.max(next, 1), this.maxQuantity() || 1));
  }

  setQuantity(value: number): void {
    const n = Math.floor(Number(value) || 1);
    this.quantity.set(Math.min(Math.max(n, 1), this.maxQuantity() || 1));
  }

  order(): void {
    const meal = this.meal();
    const kitchen = this.kitchen();
    if (!meal || !kitchen || this.submitting()) return;
    if (!this.session.isLoggedIn()) {
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    if (!this.session.isUser()) return;

    this.submitting.set(true);
    this.ordersService
      .create({
        kitchen_id: kitchen._id,
        items: [{ meal_id: meal._id, quantity: this.quantity() }],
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
