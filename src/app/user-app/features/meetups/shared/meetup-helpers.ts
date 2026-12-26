import { Meetup } from '../../../../libs/models/api.models';
import { toAppError } from '../../../../libs/utils/errors';
import { ar } from '../../../../libs/utils/format';

/** Arabic text for join/leave errors the shared error map does not cover yet. */
const EXTRA_MESSAGES: [string, string][] = [
  ['Registration for this meetup is closed', 'التسجيل في هذا التجمع مغلق حاليًا'],
  ['This meetup has been cancelled', 'تم إلغاء هذا التجمع'],
  ['Your registration for this meetup was declined', 'اعتذر المنظم عن قبول طلبك في هذا التجمع'],
  ['Cannot leave a meetup that has already ended', 'لا يمكن الاعتذار عن تجمع انتهى بالفعل'],
  ['Meetup not found', 'التجمع غير موجود'],
  ['You cannot join a meetup you organize', 'أنت منظم هذا التجمع، لا يمكنك التسجيل فيه كمتطوع'],
];

export function meetupErrorMessage(err: unknown): string {
  const e = toAppError(err);
  const lower = (e.serverMessage || '').toLowerCase();
  const hit = EXTRA_MESSAGES.find(([en]) => lower.startsWith(en.toLowerCase()));
  return hit ? hit[1] : e.message;
}

/**
 * Google Maps link for a meetup: its google_maps_url, else a search for its lat/lng,
 * else a search for "governorate - meeting point". '' only when the meetup has no place at all.
 */
export function meetupMapsUrl(m: Meetup): string {
  if (m.google_maps_url) return m.google_maps_url;
  if (m.latitude != null && m.longitude != null) return `https://www.google.com/maps/search/?api=1&query=${m.latitude},${m.longitude}`;
  const place = [meetupPlace(m), ar(m.country_ar, m.country_en) || 'مصر'].filter(Boolean).join(' - ');
  return meetupPlace(m) ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}` : '';
}

export function meetupTitle(m: Meetup): string {
  return ar(m.title_ar, m.title_en);
}

/** "الجيزة - قرية البدرشين" */
export function meetupPlace(m: Meetup): string {
  const loc = ar(m.location_ar, m.location_en);
  const gov = m.governorate || ar(m.city_ar, m.city_en);
  const point = m.meeting_point || loc;
  return [gov, point].filter(Boolean).join(' - ');
}

export function meetupGovernorate(m: Meetup): string {
  return m.governorate || ar(m.city_ar, m.city_en) || '';
}

/** "نحتاج 5 متطوعين" (remaining spots, Arabic plural rules) */
export function needText(m: Meetup): string {
  if (m.number_of_needed_attendees == null) return 'مفتوح بدون حد أقصى';
  const left = m.remaining_spots ?? Math.max(0, m.number_of_needed_attendees - (m.number_of_attendees ?? 0));
  if (left <= 0) return 'اكتمل العدد';
  if (left === 1) return 'نحتاج متطوعًا واحدًا';
  if (left === 2) return 'نحتاج متطوعَين';
  return `نحتاج ${left} ${left <= 10 ? 'متطوعين' : 'متطوعًا'}`;
}

/** "متبقي 2 متطوع" / "متبقي 10 متطوعين" badge; '' for open meetups */
export function spotsLabel(m: Meetup): string {
  const r = m.remaining_spots;
  if (r === null || r === undefined) return '';
  if (r <= 0) return 'اكتمل العدد';
  return `متبقي ${r} ${r >= 3 && r <= 10 ? 'متطوعين' : 'متطوع'}`;
}

/** "30 متطوعًا" / "100 متطوع" */
export function volunteersLabel(n: number): string {
  if (n === 1) return 'متطوع واحد';
  if (n === 2) return 'متطوعان';
  const tail = n % 100;
  const num = n.toLocaleString('en-US');
  if (tail >= 3 && tail <= 10) return `${num} متطوعين`;
  if (tail >= 11) return `${num} متطوعًا`;
  return `${num} متطوع`;
}

export type MeetupAction =
  | { kind: 'join'; label: string; hint?: string }
  | { kind: 'leave'; label: string; status: string; tone: 'success' | 'waiting' }
  | { kind: 'status'; label: string; status: string; tone: 'success' | 'waiting' }
  | { kind: 'disabled'; label: string };

/**
 * What the volunteer can do with this meetup (join / leave / nothing and why).
 * `role` decides the approval hint: only normal volunteers wait for the organizer; verified ones join directly.
 */
export function meetupAction(m: Meetup, opts: { kitchen: boolean; role?: string | null }): MeetupAction {
  if (m.is_owner) return { kind: 'disabled', label: 'أنت منظم هذا التجمع' };
  const reg = m.my_registration?.status;
  const upcoming = !m.state || m.state === 'upcoming';
  if (reg === 'approved') {
    return upcoming
      ? { kind: 'leave', label: 'الاعتذار عن الحضور', status: 'أنت مسجل في هذا التجمع', tone: 'success' }
      : { kind: 'status', label: m.state === 'ongoing' ? 'التجمع قائم الآن' : 'انتهى التجمع', status: 'أنت مسجل في هذا التجمع', tone: 'success' };
  }
  if (reg === 'pending') {
    return upcoming
      ? { kind: 'leave', label: 'إلغاء طلب الانضمام', status: 'طلبك قيد مراجعة المنظم', tone: 'waiting' }
      : { kind: 'disabled', label: 'انتهى التسجيل' };
  }
  if (reg === 'rejected') return { kind: 'disabled', label: 'لم يتم قبول طلبك' };
  if (m.state === 'cancelled') return { kind: 'disabled', label: 'تم إلغاء التجمع' };
  if (m.state === 'ongoing') return { kind: 'disabled', label: 'التجمع قائم الآن' };
  if (m.state === 'completed') return { kind: 'disabled', label: 'انتهى التجمع' };
  if (m.registration_open === false) return { kind: 'disabled', label: 'التسجيل مغلق' };
  if (m.remaining_spots === 0) return { kind: 'disabled', label: 'اكتمل العدد' };
  if (opts.kitchen) return { kind: 'disabled', label: 'الانضمام متاح لحسابات المتطوعين' };
  const waits = m.requires_approval && (!opts.role || opts.role === 'normal');
  return { kind: 'join', label: 'انضم للتجمع', hint: waits ? 'الانضمام يتطلب موافقة المنظم' : undefined };
}
