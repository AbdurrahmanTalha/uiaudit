import { ANCHOR_HREF_PATTERN, NON_PAGE_EXTENSIONS } from '../constants/index';
import { stripHash } from '../utils/index';

const isNavigableHref = (href: string): boolean => !/^(mailto|tel|javascript|data):/i.test(href.trim());

const looksLikePage = (url: URL): boolean =>
  !NON_PAGE_EXTENSIONS.some((extension) => url.pathname.toLowerCase().endsWith(extension));

export const sameOriginPageLinks = (html: string, pageUrl: string): string[] => {
  const origin = new URL(pageUrl).origin;
  const links = new Set<string>();

  for (const match of html.matchAll(ANCHOR_HREF_PATTERN)) {
    const href = match[2].replace(/&amp;/g, '&');

    if (!isNavigableHref(href)) {
      continue;
    }

    const absolute = new URL(href, pageUrl);

    if (absolute.origin === origin && looksLikePage(absolute)) {
      links.add(stripHash(absolute.toString()));
    }
  }

  return [...links];
};
