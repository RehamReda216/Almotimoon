import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

interface Pt { x: number; y: number; v: number; label: string; showLabel: boolean }

/**
 * Hand-built SVG line chart (dash-home "LineChart" 340×114): smooth #37624D line, #4A8266 area fade,
 * white dots, the last point filled with its value above, 9px weekday labels.
 */
@Component({
  selector: 'growth-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <svg viewBox="0 0 340 114" class="h-auto w-full overflow-visible" role="img" [attr.aria-label]="summary()">
      <defs>
        <linearGradient id="growth-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4A8266" stop-opacity="0.22" />
          <stop offset="1" stop-color="#4A8266" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      @if (points().length > 1) {
        <path [attr.d]="area()" fill="url(#growth-fill)" />
        <path [attr.d]="line()" fill="none" stroke="#37624D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      }
      @for (p of points(); track $index; let last = $last) {
        @if (last) {
          <circle [attr.cx]="p.x" [attr.cy]="p.y" r="5" fill="#37624D" stroke="#fff" stroke-width="1.5" />
          <text [attr.x]="p.x" [attr.y]="p.y - 9" text-anchor="middle" font-size="9" font-weight="700" fill="#37624D" font-family="Tajawal">{{ p.v }}</text>
        } @else if (dots()) {
          <circle [attr.cx]="p.x" [attr.cy]="p.y" r="3" fill="#fff" stroke="#37624D" stroke-width="1.5" />
        }
        @if (p.showLabel) {
          <text [attr.x]="p.x" y="108" text-anchor="middle" font-size="9" fill="#7A9E8A" font-family="Tajawal">{{ p.label }}</text>
        }
      }
    </svg>
  `,
})
export class GrowthChartComponent {
  labels = input<string[]>([]);
  values = input<number[]>([]);

  private readonly left = 12;
  private readonly width = 316;
  private readonly top = 14;
  private readonly height = 76;

  dots = computed(() => this.values().length <= 14);

  points = computed<Pt[]>(() => {
    const vals = this.values();
    const n = vals.length;
    if (!n) return [];
    const max = Math.max(...vals, 1);
    const step = n > 1 ? this.width / (n - 1) : 0;
    const every = n > 14 ? Math.ceil(n / 7) : 1;
    return vals.map((v, i) => ({
      x: n > 1 ? this.left + i * step : this.left + this.width / 2,
      y: this.top + this.height - (v / max) * this.height,
      v,
      label: shortLabel(this.labels()[i] ?? ''),
      showLabel: i % every === (n - 1) % every,
    }));
  });

  line = computed(() => smoothPath(this.points(), this.top, this.top + this.height));
  area = computed(() => {
    const pts = this.points();
    if (pts.length < 2) return '';
    const base = this.top + this.height;
    return `${smoothPath(pts, this.top, base)} L${pts[pts.length - 1].x},${base} L${pts[0].x},${base} Z`;
  });

  summary = computed(() => this.labels().map((l, i) => `${l}: ${this.values()[i] ?? 0}`).join('، '));
}

/** "الاثنين" → "اثن", "يناير" → "ينا"; numeric labels ("5/12") stay. */
function shortLabel(label: string): string {
  if (/\d/.test(label)) return label;
  const s = label.startsWith('ال') ? label.slice(2) : label;
  return s.slice(0, 3);
}

/** Catmull-Rom spline through the points, as cubic béziers. */
function smoothPath(pts: Pt[], minY: number, maxY: number): string {
  const clamp = (y: number) => Math.min(maxY, Math.max(minY, y));
  if (!pts.length) return '';
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + ((p2.x - p0.x) / 6);
    const c1y = clamp(p1.y + ((p2.y - p0.y) / 6));
    const c2x = p2.x - ((p3.x - p1.x) / 6);
    const c2y = clamp(p2.y - ((p3.y - p1.y) / 6));
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}
