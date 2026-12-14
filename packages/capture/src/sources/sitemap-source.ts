import { defineSource } from '@uiaudit/core';
import { SITEMAP_LOC_PATTERN, SITEMAP_SOURCE_ID } from '../constants/index';
import type { TSitemapOptionsInput } from '../types/index';
import { resolveRootRelative } from '../utils/index';
import { sitemapOptionsSchema } from '../validators/index';
import { fetchText } from './fetch-text';
import { urlsToTargets } from './to-targets';

const decodeXml = (value: string): string =>
  value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");

export const parseSitemapLocations = (xml: string): string[] =>
  [...xml.matchAll(SITEMAP_LOC_PATTERN)].map((match) => decodeXml(match[1]).trim()).filter(Boolean);

const isSitemapIndex = (xml: string): boolean => /<sitemapindex[\s>]/i.test(xml);

export const readSitemap = async (url: string, limit: number): Promise<string[]> => {
  const xml = await fetchText(url);
  const locations = parseSitemapLocations(xml);

  if (!isSitemapIndex(xml)) {
    return [...new Set(locations)].slice(0, limit);
  }

  const pages: string[] = [];

  for (const childSitemap of locations) {
    if (pages.length >= limit) {
      break;
    }

    pages.push(...(await readSitemap(childSitemap, limit - pages.length)));
  }

  return [...new Set(pages)].slice(0, limit);
};

export const sitemapSource = defineSource<TSitemapOptionsInput>({
  id: SITEMAP_SOURCE_ID,
  options: sitemapOptionsSchema,
  async targets(options, context) {
    const parsed = sitemapOptionsSchema.parse(options);
    const url = resolveRootRelative(parsed.url, context.baseUrl ?? context.context?.baseUrl);

    return urlsToTargets(await readSitemap(url, parsed.limit), parsed.profile);
  },
});
