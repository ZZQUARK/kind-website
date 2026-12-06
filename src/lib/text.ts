export type Lang = 'en' | 'th';
export const LANGS: Lang[] = ['en', 'th'];

/** A piece of text in both languages. Every editable text field in the admin has this shape. */
export type L = { en: string; th: string };
/** A list of lines or paragraphs in both languages. */
export type LList = { en: string[]; th: string[] };

export function t(v: L | undefined | null, lang: Lang): string {
  if (!v) return '';
  return v[lang] || v.en || v.th || '';
}

export function tl(v: LList | undefined | null, lang: Lang): string[] {
  if (!v) return [];
  return (v[lang] && v[lang].length ? v[lang] : v.en) || [];
}

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function esc(s: string): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

/**
 * Two markers are allowed in text:
 *   [[...]]  text still to confirm. Highlighted while the site is in draft mode, plain text after.
 *   <<...>>  keeps a name on one line (Thai names can otherwise break in the middle).
 * Line breaks become <br>.
 */
function markers(s: string, draft: boolean): string {
  return s
    .replace(/&lt;&lt;(.+?)&gt;&gt;|<<(.+?)>>/g, (_m, a, b) => `<span class="nw">${a ?? b}</span>`)
    .replace(/\[\[([\s\S]+?)\]\]/g, (_m, a) => (draft ? `<mark class="tbc">${a}</mark>` : a))
    .replace(/\n/g, '<br>');
}

/** Content from the admin: escaped first, so it can never add HTML, links or scripts. */
export function rich(s: string, draft: boolean): string {
  return markers(esc(s), draft);
}

/** Interface text written in code: may contain simple HTML such as <strong>. */
export function ui(s: string, draft: boolean): string {
  return markers(s, draft);
}

/** Text with the markers removed, for alt text, titles and links. */
export function plain(s: string): string {
  return String(s ?? '').replace(/\[\[|\]\]|<<|>>/g, '');
}

export const fmt = (n: number) => Number(n).toLocaleString('en-US');

export function usd(thb: number, rate: number): number {
  const v = thb / rate;
  return v >= 100 ? Math.round(v / 5) * 5 : Math.round(v);
}
