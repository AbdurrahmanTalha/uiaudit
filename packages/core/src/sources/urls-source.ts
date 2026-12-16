import { defineSource } from '../define/index';
import type { ISourceContext, ITarget, TPageDef, TUrlEntry, TUrlsSourceOptions } from '../types/index';
import { urlsSourceOptionsSchema } from '../validators/index';
import { idFromUrl, resolveUrl } from './url-resolution';

const targetFromEntry = (entry: TUrlEntry, ctx: ISourceContext): ITarget => {
  if (typeof entry === 'string') {
    const url = resolveUrl(entry, ctx.baseUrl);

    return { id: idFromUrl(url), url };
  }

  const url = resolveUrl(entry.url, ctx.baseUrl);

  return {
    id: entry.id ?? idFromUrl(url),
    url,
    ...(entry.do ? { do: entry.do } : {}),
    ...(entry.waitFor ? { waitFor: entry.waitFor } : {}),
    ...(entry.profile !== undefined ? { profile: entry.profile } : {}),
  };
};

export const targetFromPageDef = (page: TPageDef, ctx: ISourceContext): ITarget => ({
  id: page.id,
  url: resolveUrl(page.url, ctx.baseUrl ?? ctx.context?.baseUrl),
  ...(page.do.length > 0 ? { do: page.do } : {}),
  ...(page.waitFor ? { waitFor: page.waitFor } : {}),
  ...(page.profile !== undefined ? { profile: page.profile } : {}),
});

export const urlsSource = defineSource<TUrlsSourceOptions>({
  id: 'urls',
  options: urlsSourceOptionsSchema,
  async targets(options, ctx) {
    const fromContext = options.fromContext
      ? (ctx.context?.pages ?? []).map((page) => targetFromPageDef(page, ctx))
      : [];

    return [...options.urls.map((entry) => targetFromEntry(entry, ctx)), ...fromContext];
  },
});
