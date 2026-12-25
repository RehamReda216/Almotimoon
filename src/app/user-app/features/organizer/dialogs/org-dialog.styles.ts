// Shared Tailwind class strings for the organizer dialogs (org-d1 … org-d13). Numbers come from specs/org-d*.txt.

/** Field label: Tajawal 500 11/16 #6D632C (wizard, reviews log). */
export const ORG_LABEL = 'block text-[11px] font-medium leading-4 text-[#6D632C]';

/** Raw input: h40, #FFFEFA, 0.67px #DCE3DA, r8, 11px #49421D, placeholder 50 %. Explicit borders/padding beat the Flowbite base styles. */
export const ORG_INPUT =
  'block h-10 w-full rounded-lg border-[0.67px] border-solid border-[#DCE3DA] bg-[#FFFEFA] px-[13px] py-0 text-[11px] leading-4 text-[#49421D] ' +
  'placeholder:text-[#49421D]/50 shadow-none outline-none transition focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15';

/** Raw textarea (same look, padding 11/13). */
export const ORG_TEXTAREA =
  'block w-full resize-none rounded-lg border-[0.67px] border-solid border-[#DCE3DA] bg-[#FFFEFA] px-[13px] py-[11px] text-[11px] leading-4 text-[#49421D] ' +
  'placeholder:text-[#49421D]/50 shadow-none outline-none transition focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15';

/** Invalid state add-on. */
export const ORG_INVALID = '!border-danger focus:!ring-danger/15';

/** Primary footer button: h51, #4A8266, r8, 16px white, shadow 0 8 20 #4A8266/20%. */
export const ORG_PRIMARY_BTN =
  'inline-flex h-[51px] items-center justify-center gap-2 rounded-lg bg-primary-600 px-[22px] text-[16px] font-normal leading-6 text-white ' +
  'shadow-[0_8px_20px_rgba(74,130,102,0.20)] transition hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-200 ' +
  'disabled:cursor-not-allowed disabled:opacity-60';

/** Secondary footer button: h51, 0.67px #DCE8DF, r8, 16px #49421D. */
export const ORG_SECONDARY_BTN =
  'inline-flex h-[51px] items-center justify-center gap-2 rounded-lg border-[0.67px] border-line px-4 text-[16px] font-normal leading-6 text-[#49421D] ' +
  'transition hover:bg-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-200 disabled:opacity-60';

/** Inline field error. */
export const ORG_ERROR = 'pt-1 text-[10px] leading-[15px] text-danger';

/** The two dialog panel paddings in the frames (28/34/34/34) are already applied by app-dialog look="dialog". */
export const ORG_DIALOG_PANEL = '!bg-page';
