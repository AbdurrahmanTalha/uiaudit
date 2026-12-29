import { defineSource } from '../define/index';
import type { ISourceContext, ITarget, TUrlEntry, TUrlsSourceOptions } from '../types/index';
import { urlsSourceOptionsSchema } from '../validators/index';
import { pageIdOf } from './page-defs';
import { idFromUrl, resolveUrl } from './url-resolution';

const targetFromEntry = (entry: TUrlEntry, ctx: ISourceContext): ITarget => {
  if (typeof entry === 'string') {
    const url = resolveUrl(entry, ctx.baseUrl);

    return { id: idFromUrl(url), url };
  }

  const url = resolveUrl(entry.url, ctx.baseUrl);

  return {
    id: pageIdOf(entry, ctx.baseUrl),
    url,
    ...(entry.do.length > 0 ? { do: entry.do } : {}),
    ...(entry.waitFor ? { waitFor: entry.waitFor } : {}),
    ...(entry.profile !== undefined ? { profile: entry.profile } : {}),
  };
};

export const urlsSource = defineSource<TUrlsSourceOptions>({
  id: 'urls',
  options: urlsSourceOptionsSchema,
  async targets(options, ctx) {
    return options.urls.map((entry) => targetFromEntry(entry, ctx));
  },
});
