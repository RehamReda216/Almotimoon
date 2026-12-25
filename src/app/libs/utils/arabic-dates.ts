import { Pipe, PipeTransform } from '@angular/core';

/**
 * Date helpers matching the Figma copy. The designs use Western digits (0-9) with Arabic words:
 *   hijriDay()      → "السبت، 22 رمضان"
 *   gregorianDate() → "06 ديسمبر 2024"
 *   timeRange()     → "04:00 م – 07:00 م"
 *   timeAgo()       → "منذ يومين" / "منذ شهرين" / "منذ 5 دقائق"
 * Legacy formatDate()/formatTime() in format.ts keep Arabic-Indic digits for existing pages.
 */

type DateInput = string | number | Date | null | undefined;

const toDate = (v: DateInput): Date | null => {
  if (v === null || v === undefined || v === '') return null;
  const d = v instanceof Date ? v : new Date(v);
  return isNaN(d.getTime()) ? null : d;
};

const weekdayFmt = new Intl.DateTimeFormat('ar-EG', { weekday: 'long' });
const hijriPartsFmt = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
const gregMonthFmt = new Intl.DateTimeFormat('ar-EG', { month: 'long' });

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Hijri day + month (+ optional year): "22 رمضان" / "22 رمضان 1446". */
export function hijriDate(value: DateInput, withYear = false): string {
  const d = toDate(value);
  if (!d) return '';
  const parts = hijriPartsFmt.formatToParts(d);
  const day = parts.find(p => p.type === 'day')?.value ?? '';
  const month = parts.find(p => p.type === 'month')?.value ?? '';
  const year = parts.find(p => p.type === 'year')?.value ?? '';
  return withYear ? `${day} ${month} ${year}` : `${day} ${month}`;
}

/** "السبت، 22 رمضان" (meetup cards). */
export function hijriDay(value: DateInput, withYear = false): string {
  const d = toDate(value);
  return d ? `${weekdayFmt.format(d)}، ${hijriDate(d, withYear)}` : '';
}

/** Arabic weekday: "السبت". */
export function weekday(value: DateInput): string {
  const d = toDate(value);
  return d ? weekdayFmt.format(d) : '';
}

/** "06 ديسمبر 2024" (past meetups, tables). `short` drops the year. */
export function gregorianDate(value: DateInput, short = false): string {
  const d = toDate(value);
  if (!d) return '';
  const base = `${pad2(d.getDate())} ${gregMonthFmt.format(d)}`;
  return short ? base : `${base} ${d.getFullYear()}`;
}

/** "04:00 م" (12-hour, Western digits, ص/م). */
export function clockTime(value: DateInput): string {
  const d = toDate(value);
  if (!d) return '';
  const h = d.getHours();
  const h12 = h % 12 || 12;
  return `${pad2(h12)}:${pad2(d.getMinutes())} ${h < 12 ? 'ص' : 'م'}`;
}

/** "04:00 م – 07:00 م". Without an end, `defaultHours` after the start is used (0 = only the start). */
export function timeRange(start: DateInput, end?: DateInput, defaultHours = 0): string {
  const s = toDate(start);
  if (!s) return '';
  let e = toDate(end);
  if (!e && defaultHours > 0) e = new Date(s.getTime() + defaultHours * 3_600_000);
  return e ? `${clockTime(s)} – ${clockTime(e)}` : clockTime(s);
}

/** "06/12/2024" (dashboard tables). */
export function numericDate(value: DateInput): string {
  const d = toDate(value);
  return d ? `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}` : '';
}

/** Arabic counted noun: 1 → "يوم", 2 → "يومين", 3-10 → "3 أيام", 11+ → "11 يومًا". */
function counted(n: number, one: string, two: string, few: string, many: string): string {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}

/** "منذ لحظات" · "منذ 5 دقائق" · "منذ ساعة" · "منذ يومين" · "منذ 3 أسابيع" · "منذ شهرين" · "منذ سنة". */
export function timeAgo(value: DateInput, now: Date = new Date()): string {
  const d = toDate(value);
  if (!d) return '';
  const sec = Math.round((now.getTime() - d.getTime()) / 1000);
  if (sec < 0) return timeUntil(d, now);
  if (sec < 60) return 'منذ لحظات';
  const min = Math.floor(sec / 60);
  if (min < 60) return `منذ ${counted(min, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة')}`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `منذ ${counted(hr, 'ساعة', 'ساعتين', 'ساعات', 'ساعة')}`;
  const day = Math.floor(hr / 24);
  if (day < 7) return day === 1 ? 'منذ يوم' : `منذ ${counted(day, 'يوم', 'يومين', 'أيام', 'يومًا')}`;
  if (day < 30) {
    const w = Math.floor(day / 7);
    return `منذ ${counted(w, 'أسبوع', 'أسبوعين', 'أسابيع', 'أسبوعًا')}`;
  }
  if (day < 365) {
    const m = Math.floor(day / 30);
    return `منذ ${counted(m, 'شهر', 'شهرين', 'أشهر', 'شهرًا')}`;
  }
  const y = Math.floor(day / 365);
  return `منذ ${counted(y, 'سنة', 'سنتين', 'سنوات', 'سنة')}`;
}

/** "بعد ساعتين" · "بعد 3 أيام" · "غدًا". */
export function timeUntil(value: DateInput, now: Date = new Date()): string {
  const d = toDate(value);
  if (!d) return '';
  const min = Math.round((d.getTime() - now.getTime()) / 60000);
  if (min <= 0) return timeAgo(d, now);
  if (min < 60) return `بعد ${counted(min, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة')}`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `بعد ${counted(hr, 'ساعة', 'ساعتين', 'ساعات', 'ساعة')}`;
  const day = Math.floor(hr / 24);
  if (day === 1) return 'غدًا';
  return `بعد ${counted(day, 'يوم', 'يومين', 'أيام', 'يومًا')}`;
}

/** True when the date is within the current week (Sat-Fri, Egyptian week). */
export function isThisWeek(value: DateInput, now: Date = new Date()): boolean {
  const d = toDate(value);
  if (!d) return false;
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 1) % 7)); // back to Saturday
  const end = new Date(start.getTime() + 7 * 86_400_000);
  return d >= start && d < end;
}

/**
 * {{ m.date | arDateFmt: 'hijriDay' }} · {{ m.date | arDateFmt: 'gregorian' }} · {{ m.date | arDateFmt: 'time' }}
 * {{ m.date | arDateFmt: 'range': m.end_date }} · {{ r.createdAt | arDateFmt: 'ago' }}
 */
@Pipe({ name: 'arDateFmt', standalone: true })
export class ArDateFmtPipe implements PipeTransform {
  transform(
    value: DateInput,
    mode: 'hijriDay' | 'hijri' | 'gregorian' | 'gregorianShort' | 'time' | 'range' | 'ago' | 'until' | 'numeric' | 'weekday' = 'gregorian',
    end?: DateInput,
  ): string {
    switch (mode) {
      case 'hijriDay': return hijriDay(value);
      case 'hijri': return hijriDate(value, true);
      case 'gregorianShort': return gregorianDate(value, true);
      case 'time': return clockTime(value);
      case 'range': return timeRange(value, end);
      case 'ago': return timeAgo(value);
      case 'until': return timeUntil(value);
      case 'numeric': return numericDate(value);
      case 'weekday': return weekday(value);
      default: return gregorianDate(value);
    }
  }
}

/** Western-digit number with thousands separators: 1234 → "1,234". */
export function formatCount(value: number | null | undefined): string {
  return new Intl.NumberFormat('en-US').format(value ?? 0);
}

@Pipe({ name: 'count', standalone: true })
export class CountPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return formatCount(value);
  }
}
