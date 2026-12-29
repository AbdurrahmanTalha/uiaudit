import type { IUiauditConfig, TPageDef, TUrlEntry } from '../types/index';
import { describeZodError, UiauditConfigError } from '../utils/index';
import { urlsSourceOptionsSchema } from '../validators/index';
import { idFromUrl, resolveUrl } from './url-resolution';

export const pageIdOf = (entry: Exclude<TUrlEntry, string>, baseUrl?: string): string =>
  entry.id ?? idFromUrl(resolveUrl(entry.url, baseUrl));

const urlEntriesOf = (config: IUiauditConfig): TUrlEntry[] =>
  (config.sources ?? [])
    .filter((source) => source.use === 'urls')
    .flatMap(({ use, ...options }) => {
      const parsed = urlsSourceOptionsSchema.safeParse(options);

      if (!parsed.success) {
        throw new UiauditConfigError(`Invalid options for source '${use}': ${describeZodError(parsed.error)}`);
      }

      return parsed.data.urls;
    });

export const pageDefsOf = (config: IUiauditConfig): TPageDef[] => {
  const byId = new Map<string, TPageDef>();

  for (const entry of urlEntriesOf(config)) {
    if (typeof entry === 'string') {
      continue;
    }

    const id = pageIdOf(entry, config.baseUrl);

    if (!byId.has(id)) {
      byId.set(id, { ...entry, id });
    }
  }

  return [...byId.values()];
};
