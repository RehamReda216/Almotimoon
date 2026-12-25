import { Kitchen, Meal } from '../../../../libs/models/api.models';
import { ar } from '../../../../libs/utils/format';

/** Western-digit helpers for the redesigned meal screens (the Figma copy uses "يكفى 100 شخص", "مدة التحضير 6 ساعات"). */
const num = (n: number) => n.toLocaleString('en-US');

export function mealKitchen(m: Meal | null | undefined): Kitchen | null {
  const k = m?.kitchen_id;
  return k && typeof k === 'object' ? k : null;
}

export function mealName(m: Meal): string {
  return ar(m.name_ar, m.name_en);
}

/** "ميامى - الاسكندرية": the pickup kitchen's address and city (or its name). */
export function mealPlace(m: Meal): string {
  const k = mealKitchen(m);
  if (!k) return '';
  const parts = [k.location?.address, k.location?.city].filter(Boolean);
  return parts.length ? parts.join(' - ') : ar(k.name_ar, k.name_en);
}

/** "يكفى 50 شخص" / "يكفى 3 - 5 أشخاص" */
export function servingsText(m: Meal): string {
  const min = m.min_number_of_servings || 0;
  const max = m.max_number_of_servings || 0;
  if (!min && !max) return '';
  const top = Math.max(min, max);
  const noun = top >= 3 && top <= 10 ? 'أشخاص' : 'شخص';
  if (min && max && min !== max) return `يكفى ${num(Math.min(min, max))} - ${num(top)} ${noun}`;
  if (top === 1) return 'يكفى شخصًا واحدًا';
  if (top === 2) return 'يكفى شخصين';
  return `يكفى ${num(top)} ${noun}`;
}

/** "30 دقيقة", "6 ساعات", "3 أيام" */
export function durationText(minutes?: number | null): string {
  if (!minutes) return '';
  const plural = (n: number, one: string, two: string, few: string, many: string) =>
    n === 1 ? one : n === 2 ? two : n <= 10 ? `${num(n)} ${few}` : `${num(n)} ${many}`;
  if (minutes < 60) return plural(minutes, 'دقيقة واحدة', 'دقيقتين', 'دقائق', 'دقيقة');
  if (minutes < 60 * 24 || minutes % (60 * 24) !== 0) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    const hours = plural(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة');
    return m ? `${hours} و${plural(m, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة')}` : hours;
  }
  const d = minutes / (60 * 24);
  if (d % 7 === 0) return plural(d / 7, 'أسبوع', 'أسبوعين', 'أسابيع', 'أسبوعًا');
  return plural(d, 'يوم', 'يومين', 'أيام', 'يومًا');
}

export function prepText(m: Meal): string {
  const d = durationText(m.prepartion_time);
  return d ? `مدة التحضير ${d}` : '';
}

/** "120 ج.م" / "مجانًا" */
export function priceText(value?: number | null): string {
  if (!value) return 'مجانًا';
  return `${value.toLocaleString('en-US', { maximumFractionDigits: 2 })} ج.م`;
}
