import type { IFingerprintInput } from '../types/index';
import { normalizeText, stableHash } from '../utils/index';

const sortedUnique = (values: string[]): string[] => [...new Set(values)].sort();

const textHash = (texts: string[]): string =>
  texts.length === 0 ? '' : stableHash(sortedUnique(texts.map(normalizeText)).join('\n'));

const fallbackKey = (input: IFingerprintInput): string => {
  if (input.key !== undefined) {
    return input.key;
  }

  const anchored = input.nodePaths.length > 0 || input.texts.length > 0;

  return anchored ? '' : normalizeText(input.message);
};

export const fingerprintIssue = (input: IFingerprintInput): string =>
  stableHash(
    JSON.stringify([
      input.ruleId,
      sortedUnique(input.pages),
      sortedUnique(input.nodePaths),
      textHash(input.texts),
      fallbackKey(input),
    ]),
  );
