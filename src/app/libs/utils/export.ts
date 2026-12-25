/**
 * Client-side exports for dashboard lists (API_CONTRACT §10: "Excel/PDF export done client-side").
 *
 *   exportCsv('volunteers', rows, [
 *     { header: 'الاسم', value: r => r.name },
 *     { header: 'نقاط الأثر', value: r => r.impact_points },
 *   ]);
 *   printElement(document.querySelector('#report')!, 'تقرير المتطوعين');   // browser "Save as PDF"
 */

export interface CsvColumn<T> {
  header: string;
  value: (row: T, index: number) => string | number | boolean | null | undefined | Date;
}

function cell(v: unknown): string {
  if (v === null || v === undefined) return '';
  const s = v instanceof Date ? v.toISOString() : String(v);
  // quote when needed; neutralise spreadsheet formulas (CSV injection)
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Build CSV text (CRLF line endings) without the BOM. */
export function toCsv<T>(rows: readonly T[], columns: readonly CsvColumn<T>[]): string {
  const lines = [columns.map(c => cell(c.header)).join(',')];
  rows.forEach((r, i) => lines.push(columns.map(c => cell(c.value(r, i))).join(',')));
  return lines.join('\r\n');
}

/** Trigger a browser download of any blob. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Download rows as a UTF-8 CSV with BOM so Excel shows Arabic correctly.
 * `filename` gets ".csv" and today's date appended when it has no extension.
 */
export function exportCsv<T>(filename: string, rows: readonly T[], columns: readonly CsvColumn<T>[]): void {
  const csv = '\uFEFF' + toCsv(rows, columns);
  const stamp = new Date().toISOString().slice(0, 10);
  const name = /\.\w+$/.test(filename) ? filename : `${filename}-${stamp}.csv`;
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), name);
}

/**
 * Print-to-PDF: opens a print view containing only `el` (cloned with the page's stylesheets) and calls print().
 * Without an element it prints the whole page; global print CSS hides the header, footer and `.no-print`.
 */
export function printElement(el?: HTMLElement | null, title = document.title): void {
  if (!el) {
    window.print();
    return;
  }
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  Object.assign(iframe.style, { position: 'fixed', width: '0', height: '0', border: '0', right: '0', bottom: '0' });
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument!;
  const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
    .map(n => n.outerHTML)
    .join('\n');
  doc.open();
  doc.write(
    `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${title.replace(/</g, '&lt;')}</title><base href="${document.baseURI}">${styles}` +
      `<style>@page{size:A4;margin:12mm}body{background:#fff!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}.no-print{display:none!important}</style>` +
      `</head><body class="font-tajawal text-ink">${el.outerHTML}</body></html>`,
  );
  doc.close();
  const go = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 1000);
  };
  // wait for stylesheets/fonts/images
  if (doc.readyState === 'complete') setTimeout(go, 300);
  else iframe.onload = () => setTimeout(go, 300);
}
