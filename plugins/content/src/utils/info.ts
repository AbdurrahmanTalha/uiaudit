import { INFO_DETECTORS } from '../constants/index.js';
import { escapeRegExp } from './text.js';
import { contentWordsOf } from './term-relations.js';
import { normalizePhrase } from './normalize-term.js';

const NO_IGNORED_WORDS: ReadonlySet<string> = new Set(['the', 'a', 'an', 'of', 'and', 'or']);

const detectorsFor = (item: string) => {
  const words = item.toLowerCase().split(/[\s-]+/);
  return INFO_DETECTORS.filter((detector) => detector.keywords.some((keyword) => words.includes(keyword) || item.toLowerCase() === keyword));
};

const pageWordSet = (pageText: string): Set<string> =>
  new Set(contentWordsOf(pageText, NO_IGNORED_WORDS).map((word) => normalizePhrase(word)));

const literallyPresent = (item: string, pageText: string): boolean => {
  if (new RegExp(`\\b${escapeRegExp(item)}\\b`, 'i').test(pageText)) return true;
  const words = contentWordsOf(item, NO_IGNORED_WORDS);
  const available = pageWordSet(pageText);
  return words.length > 0 && words.every((word) => available.has(word));
};

export const isInfoPresent = (item: string, pageText: string): boolean =>
  literallyPresent(item, pageText) || detectorsFor(item).some((detector) => detector.pattern.test(pageText));
