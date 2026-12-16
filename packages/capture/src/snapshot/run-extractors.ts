import type { IExtractorDefinition, IPageSnapshot } from '@uiaudit/core';
import type { Page } from 'playwright';
import { errorMessage } from '../utils/index';

const runExtractor = async (
  page: Page,
  extractor: IExtractorDefinition<unknown>,
  snapshot: Omit<IPageSnapshot, 'ext'>,
): Promise<unknown> => {
  if (extractor.onPage) {
    return extractor.onPage(page, snapshot);
  }

  if (extractor.inPage) {
    return page.evaluate(extractor.inPage);
  }

  return undefined;
};

export const runExtractors = async (
  page: Page,
  extractors: IExtractorDefinition<unknown>[],
  snapshot: Omit<IPageSnapshot, 'ext'>,
  log?: (message: string) => void,
): Promise<Record<string, unknown>> => {
  const ext: Record<string, unknown> = {};

  for (const extractor of extractors) {
    try {
      const value = await runExtractor(page, extractor, snapshot);

      if (value !== undefined) {
        ext[extractor.id] = value;
      }
    } catch (error) {
      log?.(`Extractor '${extractor.id}' failed on ${snapshot.pageId}: ${errorMessage(error)}`);
    }
  }

  return ext;
};
