import type { Lang } from './text';

/** Links typed in the admin: web addresses open as they are; site pages ("give/snake-net/") get the language in front. */
export function link(url: string, lang: Lang): { href: string; external: boolean } {
  if (/^(https?:|mailto:|tel:)/i.test(url)) return { href: url, external: /^https?:/i.test(url) };
  return { href: `/${lang}/${url.replace(/^\/+/, '')}`, external: false };
}
