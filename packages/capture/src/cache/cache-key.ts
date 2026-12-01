import { readFile } from 'node:fs/promises';
import type { IExtractorDefinition } from '@uiaudit/core';
import { CACHE_FORMAT_VERSION } from '../constants/index';
import type { ICacheKeyInput } from '../types/index';
import { hashText } from '../utils/index';

export const cacheKeyFor = (input: ICacheKeyInput): string =>
  hashText(JSON.stringify({ version: CACHE_FORMAT_VERSION, ...input }), 40);

export const extractorSignatures = (extractors: IExtractorDefinition<unknown>[]): string[] =>
  extractors.map((extractor) => `${extractor.id}@${extractor.version ?? 1}`).sort();

export const hashFileContents = async (path: string): Promise<string> => hashText(await readFile(path, 'utf8'), 40);
