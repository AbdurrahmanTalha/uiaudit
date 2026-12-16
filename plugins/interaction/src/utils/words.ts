import { MIN_STEM_LENGTH, STEM_SUFFIX_RULES, STOP_WORDS, WORD_PATTERN } from '../constants/index';
import type { TSynonymMap } from '../types/index';

const stemWord = (word: string): string => {
  for (const [suffix, replacement] of STEM_SUFFIX_RULES) {
    const stemmed = word.replace(suffix, replacement);

    if (stemmed !== word && stemmed.length >= MIN_STEM_LENGTH - 1) {
      return stemmed;
    }
  }

  return word;
};

export const wordsOf = (text: string): string[] => (text.toLowerCase().match(WORD_PATTERN) ?? []).map(stemWord);

export const meaningfulWords = (text: string, ignored: ReadonlySet<string> = new Set()): string[] =>
  wordsOf(text).filter((word) => !STOP_WORDS.has(word) && !ignored.has(word));

export const buildSynonymMap = (groups: readonly string[][]): TSynonymMap => {
  const map: TSynonymMap = new Map();

  for (const group of groups) {
    const canonical = wordsOf(group[0] ?? '').join(' ');

    for (const phrase of group) {
      for (const word of wordsOf(phrase)) {
        map.set(word, canonical);
      }
    }
  }

  return map;
};

export const canonicalWords = (words: string[], synonyms: TSynonymMap): Set<string> =>
  new Set(words.map((word) => synonyms.get(word) ?? word));

export const sharesWord = (first: Set<string>, second: Set<string>): boolean =>
  [...first].some((word) => second.has(word));
