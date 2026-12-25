import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../../environments/environment';
import { MediaRef } from '../models/api.models';

/** Resolve a backend media URL ("/media/x.png") or keep absolute URLs; fall back to a placeholder. */
export function mediaUrl(ref: MediaRef | string | null | undefined, fallback = 'assets/img/m1.jpg'): string {
  const url = typeof ref === 'string' ? ref : ref?.url;
  if (!url) return fallback;
  if (/^(https?:)?\/\//.test(url) || url.startsWith('data:') || url.startsWith('blob:')) return url;
  if (url.startsWith('assets/')) return url;
  return `${environment.mediaBaseUrl}${url.startsWith('/') ? url : '/' + url}`;
}

export function firstImage(attachments: MediaRef[] | null | undefined, fallback?: string): string {
  const img = attachments?.find(a => !a.type || a.type === 'image');
  return mediaUrl(img, fallback);
}

/** Arabic text first, English fallback. */
export function ar(arValue?: string | null, enValue?: string | null): string {
  return (arValue && arValue.trim()) || (enValue && enValue.trim()) || '';
}

const dateFmt = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit' });
const dateTimeFmt = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const hijriFmt = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', { day: 'numeric', month: 'long', year: 'numeric' });
const numberFmt = new Intl.NumberFormat('ar-EG');
const moneyFmt = new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 2 });

export function formatDate(value?: string | Date | null): string {
  return value ? dateFmt.format(new Date(value)) : '';
}
export function formatTime(value?: string | Date | null): string {
  return value ? timeFmt.format(new Date(value)) : '';
}
export function formatDateTime(value?: string | Date | null): string {
  return value ? dateTimeFmt.format(new Date(value)) : '';
}
export function formatHijri(value?: string | Date | null): string {
  return value ? hijriFmt.format(new Date(value)) : '';
}
export function formatNumber(value?: number | null): string {
  return numberFmt.format(value ?? 0);
}
/** Prices are shown in EGP; 0 means free / donated. */
export function formatPrice(value?: number | null): string {
  if (!value) return 'مجاناً';
  return `${moneyFmt.format(value)} ج.م`;
}
export function formatMinutes(minutes?: number | null): string {
  if (!minutes) return '';
  if (minutes < 60) return `${numberFmt.format(minutes)} دقيقة`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${numberFmt.format(h)} ساعة و${numberFmt.format(m)} دقيقة` : `${numberFmt.format(h)} ساعة`;
}

/** For <input type="datetime-local"> */
export function toLocalInput(value?: string | Date | null): string {
  if (!value) return '';
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

@Pipe({ name: 'media', standalone: true })
export class MediaPipe implements PipeTransform {
  transform(ref: MediaRef | string | null | undefined, fallback?: string): string {
    return mediaUrl(ref, fallback);
  }
}

@Pipe({ name: 'firstImage', standalone: true })
export class FirstImagePipe implements PipeTransform {
  transform(attachments: MediaRef[] | null | undefined, fallback?: string): string {
    return firstImage(attachments, fallback);
  }
}

@Pipe({ name: 'arDate', standalone: true })
export class ArDatePipe implements PipeTransform {
  transform(value: string | Date | null | undefined, mode: 'date' | 'time' | 'datetime' | 'hijri' = 'date'): string {
    switch (mode) {
      case 'time': return formatTime(value);
      case 'datetime': return formatDateTime(value);
      case 'hijri': return formatHijri(value);
      default: return formatDate(value);
    }
  }
}

@Pipe({ name: 'arNumber', standalone: true })
export class ArNumberPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return formatNumber(value);
  }
}

@Pipe({ name: 'price', standalone: true })
export class PricePipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return formatPrice(value);
  }
}

@Pipe({ name: 'minutes', standalone: true })
export class MinutesPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return formatMinutes(value);
  }
}

@Pipe({ name: 'ar', standalone: true })
export class ArTextPipe implements PipeTransform {
  transform(arValue?: string | null, enValue?: string | null): string {
    return ar(arValue, enValue);
  }
}

export const FORMAT_PIPES = [MediaPipe, FirstImagePipe, ArDatePipe, ArNumberPipe, PricePipe, MinutesPipe, ArTextPipe] as const;
