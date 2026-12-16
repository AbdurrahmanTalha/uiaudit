import { DEFINITION_PATTERN, MAX_DEFINITION_WORDS, REVERSE_DEFINITION_PATTERN } from '../constants/index';
import type { IFoundDefinition } from '../types/index';
import { isAbbreviationOf } from './term-relations';

const shortestMatchingTail = (abbreviation: string, words: string[]): string | null => {
  for (let size = 1; size <= Math.min(words.length, MAX_DEFINITION_WORDS); size += 1) {
    const tail = words.slice(-size).join(' ');

    if (isAbbreviationOf(abbreviation, tail)) {
      return tail;
    }
  }

  return null;
};

const forwardDefinitions = (text: string): IFoundDefinition[] =>
  [...text.matchAll(DEFINITION_PATTERN)].flatMap((match) => {
    const abbreviation = match[2] ?? '';
    const phrase = shortestMatchingTail(abbreviation, (match[1] ?? '').split(/\s+/));

    if (!phrase) {
      return [];
    }

    const offset = (match.index ?? 0) + match[0].lastIndexOf(phrase, match[0].indexOf('('));

    return [{ abbreviation, phrase, offset }];
  });

const reverseDefinitions = (text: string): IFoundDefinition[] =>
  [...text.matchAll(REVERSE_DEFINITION_PATTERN)].flatMap((match) => {
    const abbreviation = match[1] ?? '';
    const phrase = match[2] ?? '';

    return isAbbreviationOf(abbreviation, phrase) ? [{ abbreviation, phrase, offset: match.index ?? 0 }] : [];
  });

export const findDefinitions = (text: string): IFoundDefinition[] => [
  ...forwardDefinitions(text),
  ...reverseDefinitions(text),
];
