import { defineSource, type ISourceContext } from '@uiaudit/core';
import { CRAWL_SOURCE_ID } from '../constants/index';
import type { TCrawlOptions, TCrawlOptionsInput } from '../types/index';
import { resolveRootRelative, stripHash } from '../utils/index';
import { crawlOptionsSchema } from '../validators/index';
import { fetchHtml } from './fetch-text';
import { sameOriginPageLinks } from './html-links';
import { urlsToTargets } from './to-targets';

const startUrlOf = (options: TCrawlOptions, context: ISourceContext): string => {
  const base = context.baseUrl ?? context.context?.baseUrl;
  const start = options.start ?? base;

  if (!start) {
    throw new Error('The crawl source needs a start URL or a baseUrl.');
  }

  return stripHash(resolveRootRelative(start, base));
};

export const crawlSite = async (startUrl: string, limit: number, maxDepth: number): Promise<string[]> => {
  const found: string[] = [];
  const seen = new Set<string>([startUrl]);
  const queue: { url: string; depth: number }[] = [{ url: startUrl, depth: 0 }];

  while (queue.length > 0 && found.length < limit) {
    const { url, depth } = queue.shift()!;
    const html = await fetchHtml(url);

    if (html === null) {
      continue;
    }

    found.push(url);

    if (depth >= maxDepth) {
      continue;
    }

    for (const link of sameOriginPageLinks(html, url)) {
      if (seen.has(link)) {
        continue;
      }

      seen.add(link);
      queue.push({ url: link, depth: depth + 1 });
    }
  }

  return found;
};

export const crawlSource = defineSource<TCrawlOptionsInput>({
  id: CRAWL_SOURCE_ID,
  options: crawlOptionsSchema,
  async targets(options, context) {
    const parsed = crawlOptionsSchema.parse(options);
    const urls = await crawlSite(startUrlOf(parsed, context), parsed.limit, parsed.depth);

    return urlsToTargets(urls, parsed.profile);
  },
});
