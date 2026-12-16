import { DASH_PATTERN, EDGE_PUNCTUATION_PATTERN } from '../constants/index';

export const normalizeSpacing = (text: string): string => text.replace(DASH_PATTERN, '-').replace(/\s+/g, ' ').trim();

export const stripEdgePunctuation = (word: string): string => word.replace(EDGE_PUNCTUATION_PATTERN, '');

export const wordsOf = (text: string): string[] =>
  normalizeSpacing(text)
    .split(' ')
    .map(stripEdgePunctuation)
    .filter((word) => word.length > 0);

export const sentenceCount = (text: string): number => {
  const endings = normalizeSpacing(text).match(/[.!?]+(?=\s|$)/g)?.length ?? 0;
  const trailingWithoutEnding = /[.!?]\s*$/.test(text.trim()) ? 0 : 1;

  return Math.max(1, endings + trailingWithoutEnding);
};

export const comparableText = (text: string): string =>
  wordsOf(text)
    .map((word) => word.toLowerCase())
    .join(' ');

export const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const plural = (count: number, singular: string, pluralForm = `${singular}s`): string =>
  `${count} ${count === 1 ? singular : pluralForm}`;

export const quoted = (text: string): string => `"${text}"`;

export const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];

export const countBy = <T>(values: readonly T[], keyOf: (value: T) => string): Map<string, T[]> => {
  const groups = new Map<string, T[]>();

  for (const value of values) {
    const key = keyOf(value);

    groups.set(key, [...(groups.get(key) ?? []), value]);
  }

  return groups;
};

export const mostCommon = (values: readonly string[]): string | undefined =>
  [...countBy(values, (value) => value).entries()].sort((a, b) => b[1].length - a[1].length)[0]?.[0];

export const capitalize = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);
