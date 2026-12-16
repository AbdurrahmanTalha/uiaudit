import type { TTextCase } from '@uiaudit/core';
import { CALENDAR_WORDS, MINOR_TITLE_WORDS } from '../constants/index';
import { capitalize } from './text';

const isAcronym = (word: string): boolean => word.length > 1 && word === word.toUpperCase() && /\p{Lu}/u.test(word);

const isCapitalized = (word: string): boolean => /^\p{Lu}\p{Ll}/u.test(word);

const isLowercase = (word: string): boolean => /^\p{Ll}/u.test(word);

const isKeptAsWritten = (word: string, allowed: ReadonlySet<string>): boolean =>
  isAcronym(word) || /\d/.test(word) || allowed.has(word.toLowerCase()) || CALENDAR_WORDS.has(word.toLowerCase());

const letterWords = (text: string): string[] => text.split(/\s+/).filter((word) => /\p{L}/u.test(word));

const cleanWord = (word: string): string => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

const breaksSentenceCase = (text: string, allowed: ReadonlySet<string>): boolean => {
  const [first, ...rest] = letterWords(text).map(cleanWord);

  if (first === undefined) {
    return false;
  }

  if (isLowercase(first) && !isKeptAsWritten(first, allowed)) {
    return true;
  }

  return rest.some((word) => isCapitalized(word) && !isKeptAsWritten(word, allowed));
};

const breaksTitleCase = (text: string, allowed: ReadonlySet<string>): boolean =>
  letterWords(text)
    .map(cleanWord)
    .some((word, index) => {
      if (isKeptAsWritten(word, allowed)) {
        return false;
      }

      const minor = index > 0 && MINOR_TITLE_WORDS.has(word.toLowerCase());

      return minor ? false : isLowercase(word);
    });

const breaksUpperCase = (text: string): boolean => text !== text.toUpperCase();

export const breaksCase = (text: string, expected: TTextCase, allowed: ReadonlySet<string>): boolean => {
  if (expected === 'sentence') {
    return breaksSentenceCase(text, allowed);
  }

  if (expected === 'title') {
    return breaksTitleCase(text, allowed);
  }

  return breaksUpperCase(text);
};

const recaseWord = (word: string, index: number, expected: TTextCase, allowed: ReadonlySet<string>): string => {
  if (isKeptAsWritten(cleanWord(word), allowed)) {
    return word;
  }

  if (expected === 'sentence') {
    return index === 0 ? capitalize(word.toLowerCase()) : word.toLowerCase();
  }

  const minor = index > 0 && MINOR_TITLE_WORDS.has(cleanWord(word).toLowerCase());

  return minor ? word.toLowerCase() : capitalize(word.toLowerCase());
};

export const applyCase = (text: string, expected: TTextCase, allowed: ReadonlySet<string>): string => {
  if (expected === 'upper') {
    return text.toUpperCase();
  }

  let index = 0;

  return text.replace(/\S+/g, (word) => {
    if (!/\p{L}/u.test(word)) {
      return word;
    }

    const recased = recaseWord(word, index, expected, allowed);

    index += 1;

    return recased;
  });
};
