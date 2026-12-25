import { Blog, MediaRef } from '../../../libs/models/api.models';
import { mediaUrl } from '../../../libs/utils/format';

const isImage = (a: MediaRef) => !!a.url && (!a.type || a.type === 'image');
const isVideo = (a: MediaRef) => !!a.url && a.type === 'video';

export function blogTitle(b: Blog): string {
  return (b.title_ar || b.title_en || '').trim();
}

export function blogContent(b: Blog): string {
  // line breaks are kept (pre-line); runs of blank lines collapse to one
  return (b.content_ar || b.content_en || '').replace(/\r\n/g, '\n').replace(/\n[ \t]*\n(\s*\n)+/g, '\n\n').trim();
}

/** All distinct image urls of an article: the thumbnail first, then the image attachments. */
export function blogImages(b: Blog): string[] {
  const refs = [b.thumbnail, ...(b.attachments ?? [])].filter((a): a is MediaRef => !!a && isImage(a));
  return [...new Set(refs.map(a => mediaUrl(a)))];
}

/** The first video attachment (rendered as the article's media, with the cover as its poster). */
export function blogVideo(b: Blog): string | null {
  const v = b.attachments?.find(isVideo);
  return v ? mediaUrl(v) : null;
}

export type BlogMedia =
  | { kind: 'video'; src: string; poster: string }
  | { kind: 'carousel'; images: string[] }
  | { kind: 'image'; src: string }
  | { kind: 'none' };

/** How the Figma blog frames show an article's media: a video, a gallery carousel, one photo, or none (text only). */
export function blogMedia(b: Blog): BlogMedia {
  const video = blogVideo(b);
  const images = blogImages(b);
  if (video) return { kind: 'video', src: video, poster: images[0] ?? '' };
  if (images.length > 1) return { kind: 'carousel', images };
  return images.length ? { kind: 'image', src: images[0] } : { kind: 'none' };
}

/**
 * Splits the article text into the part shown in the list and the rest that "اقرأ المزيد..." reveals
 * (the mint "باقى مقال" panel). Splits on line breaks once `limit` characters are reached; a single very
 * long paragraph is cut at a word boundary.
 */
export function splitContent(text: string, limit = 700): { preview: string; rest: string } {
  const clean = text.replace(/\r\n/g, '\n').trim();
  if (clean.length <= limit * 1.3) return { preview: clean, rest: '' };
  const lines = clean.split('\n');
  let count = 0;
  let i = 0;
  while (i < lines.length && count < limit) count += lines[i++].length + 1;
  let preview = lines.slice(0, i).join('\n');
  let rest = lines.slice(i).join('\n');
  if (preview.length > limit * 1.6) {
    const cut = preview.lastIndexOf(' ', limit);
    const at = cut > limit / 2 ? cut : limit;
    rest = `${preview.slice(at).trim()}${rest ? '\n' + rest : ''}`;
    preview = `${preview.slice(0, at).trim()}…`;
  }
  return { preview: preview.trim(), rest: rest.trim() };
}
