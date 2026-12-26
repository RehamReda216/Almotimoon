import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminService, MeetupsService, NotifyService } from '../../../../libs';
import { AdminMeetupCounts, AdminMeetupRow } from '../../../../libs/models/api.models';
import { DashImageEditorComponent, EditorItem, saveAttachmentOrder } from '../../../shared/dash-image-editor.component';
import { DASH_CARD, DASH_UI, DashPill } from '../../../shared/dash-ui.components';
import { TILE_GRADIENTS, exportRows, meetupCover, meetupStateBadge, shortDate } from '../../../shared/dash-utils';
import { EGYPT_CENTER, GOVERNORATE_CENTERS } from './governorate-centers';

type StateTab = '' | 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
const PAGE = 30;
/** Google Maps zoom levels our +/− buttons step through (5 = all of Egypt … 16 = street). */
const ZOOMS = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
const ZOOM_EGYPT = 1;       // 6
const ZOOM_GOVERNORATE = 5; // 10
const ZOOM_EXACT = 9;       // 14

@Component({
  selector: 'app-admin-meetups',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...DASH_UI, RouterLink, DashImageEditorComponent],
  template: `
    <dash-page-head title="التجمعات" subtitle="إدارة وتتبع جميع تجمعات المتطوعين">
      <dash-export-menu [disabled]="!items().length" (export)="export($event)" />
    </dash-page-head>

    <div [class]="card + ' mt-5 px-5 pt-4'">
      <dash-search placeholder="ابحث عن تجمع..." [value]="q()" (search)="onSearch($event)" />
      <dash-filter-pills class="py-4" [options]="pills()" [value]="state()" (changed)="setState($any($event))" />
    </div>

    @if (error()) {
      <dash-error class="mt-5" [message]="error()" (retry)="load(true)" />
    }

    <div class="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,484fr)_minmax(0,736fr)]">
      <!-- list (right) -->
      <div class="flex flex-col gap-3 lg:max-h-[680px] lg:overflow-y-auto lg:pe-1 scrollbar-thin" role="list" aria-label="التجمعات">
        @for (m of items(); track m._id; let i = $index) {
          <article role="listitem" [class]="card + ' relative flex min-h-[87px] shrink-0 overflow-hidden transition'" dir="ltr"
            [class.!border-primary-400]="selected()?._id === m._id" [class.ring-2]="selected()?._id === m._id" [class.ring-primary-200]="selected()?._id === m._id">
            <button type="button" (click)="select(m)" class="absolute inset-0 z-0" [attr.aria-label]="'عرض موقع ' + title(m) + ' على الخريطة'" [attr.aria-pressed]="selected()?._id === m._id"></button>
            <div class="pointer-events-none relative flex w-[78px] shrink-0 items-center justify-center" [style.background]="tile(i)">
              @if (cover(m); as c) {
                <img [src]="c" alt="" class="absolute inset-0 h-full w-full object-cover" loading="lazy" />
              } @else {
                <dash-icon name="pin" [size]="22" class="text-white/90" />
              }
              @if (selected()?._id === m._id) {
                <span class="absolute inset-0 grid place-items-center bg-primary-700/25"><dash-icon name="pin" [size]="16" class="text-white" /></span>
              }
            </div>
            <div class="pointer-events-none relative flex min-w-0 flex-1 flex-col justify-center gap-1.5 p-3">
              <p class="truncate text-[13px] font-bold leading-[17px] text-ink-dash" dir="rtl" style="text-align:left">{{ title(m) }}</p>
              <p class="flex items-center gap-1.5 text-[11px] leading-4 text-[#7A9E8A]">
                <dash-icon name="pin-xs" [size]="10" />
                <span>{{ m.governorate || m.city_ar || '—' }}</span><span>·</span><span>{{ date(m.date) }}</span>
              </p>
              <div class="flex items-center justify-between gap-2">
                <dash-badge [tone]="badge(m).tone">{{ badge(m).label }}</dash-badge>
                <button type="button" (click)="editImage(m)" class="pointer-events-auto relative z-10 rounded-lg border-[0.67px] border-[#DDEEE6] bg-primary-50 px-2 py-[3px] text-[10px] font-medium leading-[15px] text-primary-700 transition hover:bg-primary-100">تعديل الصورة</button>
              </div>
            </div>
          </article>
        } @empty {
          @if (loading()) {
            @for (i of [1, 2, 3, 4, 5]; track i) { <dash-skel class="h-[87px] shrink-0" /> }
          } @else if (!error()) {
            <p [class]="card + ' p-10 text-center text-[13px] text-[#7A9E8A]'">لا توجد تجمعات مطابقة</p>
          }
        }
        @if (hasMore()) {
          <button type="button" (click)="load(false)" [disabled]="loading()" class="h-10 shrink-0 rounded-full bg-white text-[13px] font-bold text-primary-700 shadow-dash hover:bg-primary-50 disabled:opacity-60">
            {{ loading() ? 'جارٍ التحميل…' : 'تحميل المزيد' }}
          </button>
        }
      </div>

      <!-- map (left) -->
      <section [class]="card + ' flex min-h-[520px] flex-col overflow-hidden lg:h-[680px] lg:sticky lg:top-[78px]'" dir="ltr" aria-labelledby="map-title">
        <div class="flex items-center justify-between gap-3 px-5 py-4">
          <div dir="rtl" style="text-align:left">
            <h2 id="map-title" class="text-[14px] font-bold leading-[21px] text-ink-dash">خريطة التجمعات</h2>
            <p class="text-[11px] leading-4 text-[#7A9E8A]">اضغط على تجمع لعرض موقعه</p>
          </div>
          @if (selected(); as s) {
            <span class="rounded-[40px] bg-primary-50 px-3 py-[3px] text-[11px] font-medium leading-4 text-primary-700">{{ s.governorate || s.city_ar || 'مصر' }}</span>
          }
        </div>
        <div class="relative flex-1 overflow-hidden bg-[#DDDDDD]">
          @if (mapUrl(); as url) {
            <!-- Google Maps embed (no API key needed); "View larger map" sits top-left, so our zoom buttons go bottom-left -->
            <iframe [src]="url" class="absolute inset-0 h-full w-full border-0" title="خريطة موقع التجمع" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
          }
          <div class="absolute bottom-6 left-2.5 z-10 flex flex-col overflow-hidden rounded border-2 border-black/20 bg-white">
            <button type="button" (click)="zoomBy(1)" [disabled]="zoom() >= spans.length - 1" class="h-[30px] w-[30px] font-mono text-[22px] leading-[30px] text-black hover:bg-[#f4f4f4] disabled:text-black/30" aria-label="تكبير">+</button>
            <button type="button" (click)="zoomBy(-1)" [disabled]="zoom() <= 0" class="h-[30px] w-[30px] border-t border-black/10 font-mono text-[22px] leading-[30px] text-black hover:bg-[#f4f4f4] disabled:text-black/30" aria-label="تصغير">−</button>
          </div>
          @if (selected() && !hasExactLocation(selected()!)) {
            <p class="absolute right-2.5 top-2.5 z-10 rounded-full bg-white/90 px-3 py-1 text-[10px] text-[#7A9E8A]" dir="rtl">الموقع تقريبي (مركز المحافظة)</p>
          }
        </div>
        @if (selected(); as s) {
          <div class="px-4 pb-3.5 pt-3">
            <div class="flex items-center gap-3 rounded-2xl border-[0.67px] border-[rgba(55,98,77,0.09)] bg-white px-4 py-[13px] shadow-dash">
              <span class="relative grid h-[46px] w-[46px] shrink-0 place-items-center overflow-hidden rounded-xl" [style.background]="tile(indexOf(s))">
                @if (cover(s); as c) { <img [src]="c" alt="" class="absolute inset-0 h-full w-full object-cover" /> } @else { <dash-icon name="pin" [size]="18" class="text-white" /> }
              </span>
              <div class="min-w-0 flex-1">
                <p class="truncate text-[13px] font-bold leading-[17px] text-ink-dash" dir="rtl" style="text-align:left">{{ title(s) }}</p>
                <p class="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] leading-4 text-[#7A9E8A]">
                  <span>{{ s.owner_name || '—' }}</span><span>·</span><span>{{ date(s.date) }}</span><span>·</span>
                  <span class="font-medium text-primary-700">{{ s.attendees_count ?? s.number_of_attendees ?? 0 }} حاضر</span>
                </p>
              </div>
              <a [routerLink]="['/meetups', s._id]" class="hidden shrink-0 text-[11px] font-bold text-primary-600 hover:underline sm:inline">صفحة التجمع</a>
              <dash-badge [tone]="badge(s).tone">{{ badge(s).label }}</dash-badge>
            </div>
          </div>
        }
      </section>
    </div>

    <dash-image-editor [(open)]="editorOpen" [attachments]="editing()?.attachments ?? []" [saving]="savingImage()"
      title="تعديل الصورة" [eyebrow]="editing() ? title(editing()!) : ''" subtitle="الصورة الأولى هي غلاف التجمع." (save)="saveImage($event)" />
  `,
})
export class AdminMeetupsComponent implements OnInit {
  private admin = inject(AdminService);
  private meetups = inject(MeetupsService);
  private notify = inject(NotifyService);
  private route = inject(ActivatedRoute);
  private sanitizer = inject(DomSanitizer);

  readonly card = DASH_CARD;
  readonly spans = ZOOMS;
  items = signal<AdminMeetupRow[]>([]);
  total = signal(0);
  counts = signal<AdminMeetupCounts | null>(null);
  loading = signal(true);
  error = signal('');
  q = signal('');
  state = signal<StateTab>('');
  page = 1;
  selected = signal<AdminMeetupRow | null>(null);
  zoom = signal(ZOOM_GOVERNORATE);
  editorOpen = signal(false);
  editing = signal<AdminMeetupRow | null>(null);
  savingImage = signal(false);

  pills = computed<DashPill[]>(() => {
    const c = this.counts();
    const list: DashPill[] = [
      { value: 'upcoming', label: 'لم يتم بعد', count: c?.upcoming ?? null },
      { value: 'ongoing', label: 'جاري', count: c?.ongoing ?? null },
      { value: 'completed', label: 'تم', count: c?.completed ?? null },
      { value: '', label: 'الكل', count: c?.all ?? null },
    ];
    if ((c?.cancelled ?? 0) > 0 || this.state() === 'cancelled') list.push({ value: 'cancelled', label: 'ملغي', count: c?.cancelled ?? null });
    return list;
  });

  hasMore = computed(() => this.items().length < this.total());

  /** Google Maps embed: a pin on the selected meetup (exact lat/lng, else its governorate centre). */
  mapUrl = computed<SafeResourceUrl | null>(() => {
    const s = this.selected();
    const [lat, lng] = s ? this.coords(s) : EGYPT_CENTER;
    const z = ZOOMS[s ? this.zoom() : ZOOM_EGYPT];
    const where = s ? `q=${lat.toFixed(5)},${lng.toFixed(5)}` : `ll=${lat.toFixed(5)},${lng.toFixed(5)}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(`https://maps.google.com/maps?${where}&z=${z}&hl=ar&output=embed`);
  });

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap.get('q');
    if (q) this.q.set(q);
    this.load(true);
  }

  load(reset: boolean): void {
    if (reset) {
      this.page = 1;
      this.items.set([]);
    } else {
      this.page += 1;
    }
    this.loading.set(true);
    this.error.set('');
    this.admin.meetups({ q: this.q() || undefined, state: this.state() || undefined, page: this.page, limit: PAGE }).subscribe({
      next: r => {
        this.items.update(list => (reset ? r.items : [...list, ...r.items]));
        this.total.set(r.pagination?.total ?? r.items.length);
        if (r.counts) this.counts.set(r.counts);
        if (reset) this.selected.set(r.items[0] ?? null);
        this.loading.set(false);
      },
      error: (e: { message?: string }) => { this.error.set(e?.message || 'تعذّر تحميل التجمعات.'); this.loading.set(false); },
    });
  }

  onSearch(q: string): void {
    this.q.set(q);
    this.load(true);
  }

  setState(s: StateTab): void {
    this.state.set(s);
    this.load(true);
  }

  select(m: AdminMeetupRow): void {
    this.selected.set(m);
    this.zoom.set(this.hasExactLocation(m) ? ZOOM_EXACT : ZOOM_GOVERNORATE);
  }

  zoomBy(d: number): void {
    this.zoom.update(z => Math.min(ZOOMS.length - 1, Math.max(0, z + d)));
  }

  hasExactLocation(m: AdminMeetupRow): boolean {
    return typeof m.lat === 'number' && typeof m.lng === 'number' && !(m.lat === 0 && m.lng === 0);
  }

  private coords(m: AdminMeetupRow): [number, number] {
    if (this.hasExactLocation(m)) return [m.lat as number, m.lng as number];
    const g = (m.governorate || m.city_ar || '').trim();
    return GOVERNORATE_CENTERS[g] ?? EGYPT_CENTER;
  }

  editImage(m: AdminMeetupRow): void {
    this.editing.set(m);
    this.editorOpen.set(true);
  }

  saveImage(items: EditorItem[]): void {
    const m = this.editing();
    if (!m) return;
    this.savingImage.set(true);
    saveAttachmentOrder(items, (keep, files) => this.meetups.update(m._id, { keep_attachments: keep }, files)).subscribe({
      next: attachments => {
        const updated = { ...m, attachments };
        this.items.update(list => list.map(x => (x._id === m._id ? updated : x)));
        if (this.selected()?._id === m._id) this.selected.set(updated);
        this.savingImage.set(false);
        this.editorOpen.set(false);
        this.notify.success('تم تحديث صورة التجمع');
      },
      error: err => { this.savingImage.set(false); this.notify.error(err); },
    });
  }

  indexOf(m: AdminMeetupRow): number {
    return Math.max(0, this.items().findIndex(x => x._id === m._id));
  }

  title(m: AdminMeetupRow): string {
    return m.title_ar || m.title_en || '';
  }

  tile(i: number): string {
    return TILE_GRADIENTS[i % TILE_GRADIENTS.length];
  }

  cover(m: AdminMeetupRow): string | null {
    return meetupCover(m);
  }

  badge(m: AdminMeetupRow) {
    return meetupStateBadge(m.state);
  }

  date(d: string): string {
    return shortDate(d);
  }

  export(kind: 'excel' | 'pdf'): void {
    exportRows(kind, 'التجمعات', 'meetups', this.items(), [
      { header: 'العنوان', value: m => this.title(m) },
      { header: 'المنظم', value: m => m.owner_name ?? '' },
      { header: 'المحافظة', value: m => m.governorate || m.city_ar || '' },
      { header: 'التاريخ', value: m => shortDate(m.date) },
      { header: 'الحالة', value: m => this.badge(m).label },
      { header: 'الحضور', value: m => m.attendees_count ?? m.number_of_attendees ?? 0 },
      { header: 'المطلوب', value: m => m.number_of_needed_attendees ?? 'مفتوح' },
    ]);
  }
}
