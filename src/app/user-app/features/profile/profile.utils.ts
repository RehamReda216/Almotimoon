import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Meetup, MeetupOwner, User } from '../../../libs/models/api.models';
import { SessionService } from '../../../libs/services/session.service';

/** Campaign owners have their own workspace: /profile sends them to /organizer (admins stay). */
export const volunteerProfileGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  return session.role() === 'campaignOwner' ? inject(Router).createUrlTree(['/organizer']) : true;
};

/** Default hours per meetup when it has no end_date (backend DEFAULT_VOLUNTEER_HOURS). */
export const DEFAULT_MEETUP_HOURS = 4;

/** The 4 skills of "رحلتك التعلّمية": skill n is earned after n attended meetups. */
export const SKILLS = [
  { emoji: '🌱', title: 'الالتزام الميداني' },
  { emoji: '🤝', title: 'العمل الجماعي' },
  { emoji: '💬', title: 'التواصل الفعال' },
  { emoji: '📋', title: 'إدارة المهام' },
] as const;

export type SkillState = 'earned' | 'next' | 'locked';

/** "مكتسبة" / "بعد التجمع القادم" / "بعد مهمتين" / "بعد 3 مهمات" … */
export function skillHint(index: number, attended: number): string {
  const left = index + 1 - attended;
  if (left <= 0) return 'مكتسبة';
  if (left === 1) return 'بعد التجمع القادم';
  if (left === 2) return 'بعد مهمتين';
  if (left <= 10) return `بعد ${left} مهمات`;
  return `بعد ${left} مهمة`;
}

/** Profile completion: the share of the editable profile fields that are filled. */
export function profileCompletion(u: User | null): number {
  if (!u) return 0;
  const checks = [
    !!u.name?.trim(),
    !!u.email,
    !!u.title?.trim(),
    !!u.phone_number?.trim(),
    !!u.address?.trim(),
    !!u.national_id?.trim(),
    !!u.profilePicture?.url,
    (u.ID_document?.length ?? 0) >= 1,
    (u.ID_document?.length ?? 0) >= 2,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export function meetupTitle(m: Meetup): string {
  return m.title_ar || m.title_en || '';
}

/** "محافظة الإسكندرية · سموحة" */
export function meetupPlace(m: Meetup): string {
  const gov = m.governorate || m.city_ar || m.city_en || '';
  const area = m.location_ar || m.location_en || '';
  const govText = gov && !gov.startsWith('محافظة') ? `محافظة ${gov}` : gov;
  return [govText, area].filter(Boolean).join(' · ');
}

export function meetupOwner(m: Meetup): MeetupOwner | null {
  return m.owner && typeof m.owner === 'object' ? m.owner : null;
}

export function meetupHours(m: Meetup): number {
  if (m.end_date) {
    const h = (new Date(m.end_date).getTime() - new Date(m.date).getTime()) / 3_600_000;
    if (h > 0 && isFinite(h)) return Math.round(h * 10) / 10;
  }
  return DEFAULT_MEETUP_HOURS;
}

/** "4 ساعات تطوعية" with Arabic counting. */
export function hoursLabel(h: number): string {
  if (h === 1) return 'ساعة تطوعية';
  if (h === 2) return 'ساعتان تطوعيتان';
  if (Number.isInteger(h) && h >= 3 && h <= 10) return `${h} ساعات تطوعية`;
  return `${h} ساعة تطوعية`;
}

/** Egyptian local numbers → international digits for wa.me ("010…" → "2010…"). */
export function whatsappNumber(phone: string): string {
  let d = phone.replace(/[^\d]/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = '20' + d.slice(1);
  return d;
}

const LIST_MARK = /^\s*(?:[-*•✓✔]|\d+[.)\-]|[٠-٩]+[.)\-])\s*/;

/**
 * Split the admin-editable volunteer guide into checklist items. When the text uses list markers
 * ("1.", "-", "•"), the unmarked lines are kept as intro text; otherwise every line is an item.
 */
export function parseGuide(text: string | null | undefined): { intro: string[]; items: string[] } {
  const lines = (text ?? '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (!lines.some(l => LIST_MARK.test(l))) return { intro: [], items: lines };
  const intro: string[] = [];
  const items: string[] = [];
  for (const l of lines) (LIST_MARK.test(l) ? items : intro).push(l.replace(LIST_MARK, '').trim());
  return { intro, items };
}

/** The design copy, used when the settings have no guide text yet. */
export const DEFAULT_GUIDE = [
  'احضر قبل الموعد بـ 15 دقيقة للتعرف على الفريق.',
  'ارتدِ ملابس مريحة وحذاءً مناسبًا للحركة.',
  'اسأل المشرف عن أي مهمة غير واضحة — فريقنا معك.',
  'وثّق أثر التجربة وشاركنا ملاحظتك بعدها.',
];
