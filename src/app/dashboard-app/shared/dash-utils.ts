import { AccountStatus, Meetup, MeetupState, MediaRef } from '../../libs/models/api.models';
import { CsvColumn, exportCsv, printElement } from '../../libs/utils/export';
import { mediaUrl } from '../../libs/utils/format';

/** "15 مار 2024" (abbreviated month, as in the dash-* frames). */
export function shortDate(value: string | Date | null | undefined): string {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return '';
  const month = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long' }).format(d).slice(0, 3);
  return `${String(d.getDate()).padStart(2, '0')} ${month} ${d.getFullYear()}`;
}

/** Two-letter initials the way the frames show them ("أح" for أحمد). */
export function initials(name: string | null | undefined): string {
  const n = (name ?? '').trim();
  if (!n) return '؟';
  const parts = n.split(/\s+/);
  return parts.length > 1 ? parts[0].charAt(0) + parts[1].charAt(0) : n.slice(0, 2);
}

/** Avatar / tile gradients cycled by index (from the frames). */
export const DASH_GRADIENTS = [
  'linear-gradient(145deg,#37624D 0%,rgba(55,98,77,.73) 100%)',
  'linear-gradient(145deg,#4A8266 0%,rgba(74,130,102,.73) 100%)',
  'linear-gradient(145deg,#C4B76E 0%,rgba(196,183,110,.73) 100%)',
  'linear-gradient(145deg,#709E87 0%,rgba(112,158,135,.73) 100%)',
  'linear-gradient(145deg,#91843B 0%,rgba(145,132,59,.73) 100%)',
] as const;

/** Meetup / blog tile gradients (135deg) cycled by index. */
export const TILE_GRADIENTS = [
  'linear-gradient(135deg,#254133 0%,#37624D 100%)',
  'linear-gradient(135deg,#3D7A5A 0%,#5DAC81 100%)',
  'linear-gradient(135deg,#91843B 0%,#C4B76E 100%)',
  'linear-gradient(135deg,#4A8266 0%,#7DBFA0 100%)',
  'linear-gradient(135deg,#91843B 0%,#C4783B 100%)',
  'linear-gradient(135deg,#1F7A9E 0%,#4AAFCB 100%)',
  'linear-gradient(135deg,#37624D 0%,#4A8266 100%)',
] as const;

export function gradientFor(seed: string | number, list: readonly string[] = DASH_GRADIENTS): string {
  const n = typeof seed === 'number' ? seed : [...seed].reduce((a, c) => a + c.charCodeAt(0), 0);
  return list[Math.abs(n) % list.length];
}

export type BadgeTone = 'green' | 'red' | 'amber' | 'blue' | 'gold' | 'gray';

/** Meetup state → admin label ("تم / جاري / لم يتم بعد / ملغي") + badge tone. */
export function meetupStateBadge(state: MeetupState | string | undefined): { label: string; tone: BadgeTone } {
  switch (state) {
    case 'completed': return { label: 'تم', tone: 'green' };
    case 'ongoing': return { label: 'جاري', tone: 'blue' };
    case 'cancelled': return { label: 'ملغي', tone: 'red' };
    default: return { label: 'لم يتم بعد', tone: 'amber' };
  }
}

export function accountBadge(status: AccountStatus | string | undefined, activity?: string): { label: string; tone: BadgeTone } {
  if (status === 'blacklisted' || activity === 'blacklisted') return { label: 'قائمة سوداء', tone: 'red' };
  if (status === 'suspended') return { label: 'موقوف', tone: 'red' };
  if (activity === 'inactive') return { label: 'غير نشط', tone: 'red' };
  return { label: 'نشط', tone: 'green' };
}

export const REFERRAL_LABELS: Record<string, string> = {
  facebook: 'فيسبوك', instagram: 'انستجرام', friend: 'ترشيح صديق', other: 'أخرى',
};

export function meetupCover(m: Pick<Meetup, 'attachments'>): string | null {
  const img = (m.attachments as MediaRef[] | undefined)?.find(a => !a.type || a.type === 'image');
  return img?.url ? mediaUrl(img) : null;
}

export function pictureUrl(ref: MediaRef | null | undefined): string | null {
  return ref?.url ? mediaUrl(ref) : null;
}

export function pct(v: number | null | undefined): string {
  if (v === null || v === undefined) return '—';
  const r = Math.round(v);
  return `${r > 0 ? '+' : ''}${r}%`;
}

/**
 * Export the current screen's rows: Excel (CSV with BOM) or PDF (print view of a generated table).
 */
export function exportRows<T>(kind: 'excel' | 'pdf', title: string, filename: string, rows: readonly T[], columns: readonly CsvColumn<T>[]): void {
  if (kind === 'excel') {
    exportCsv(filename, rows, columns);
    return;
  }
  const esc = (v: unknown) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const el = document.createElement('div');
  el.innerHTML =
    `<h1 style="font-size:20px;font-weight:800;color:#1E3327;margin:0 0 4px">${esc(title)}</h1>` +
    `<p style="font-size:11px;color:#7A9E8A;margin:0 0 14px">${esc(new Date().toLocaleDateString('ar-EG-u-nu-latn'))} · ${rows.length}</p>` +
    `<table style="width:100%;border-collapse:collapse;font-size:11px;color:#254133">` +
    `<thead><tr>${columns.map(c => `<th style="text-align:right;background:#EFF6F2;color:#37624D;padding:6px 8px;border:1px solid #DDEEE6">${esc(c.header)}</th>`).join('')}</tr></thead>` +
    `<tbody>${rows.map((r, i) => `<tr>${columns.map(c => `<td style="padding:6px 8px;border:1px solid #EEF2EC">${esc(c.value(r, i))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  printElement(el, title);
}
