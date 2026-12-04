import { STOP_WORDS } from '../constants/index.js';
import { normalizePhrase } from './normalize-term.js';

const phraseWords = (phrase: string): string[] => phrase.split(/[\s-]+/).filter((word) => word.length > 0);

export const initialsOf = (phrase: string): string =>
  phraseWords(phrase)
    .filter((word) => !STOP_WORDS.has(word.toLowerCase()))
    .map((word) => word[0] ?? '')
    .join('');

export const isAbbreviationOf = (abbreviation: string, phrase: string): boolean => {
  const initials = initialsOf(phrase);
  return initials.length >= 2 && abbreviation.replace(/s$/, '').toUpperCase() === initials.toUpperCase();
};

export const isShortenedForm = (short: string, full: string): boolean => {
  const shortWords = short.split(' ');
  const fullWords = full.split(' ');
  return shortWords.length < fullWords.length && fullWords.slice(-shortWords.length).join(' ') === shortWords.join(' ');
};

export const contentWordsOf = (text: string, ignored: ReadonlySet<string>): string[] =>
  phraseWords(text.toLowerCase())
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter((word) => word.length > 0 && !ignored.has(word))
    .map((word) => normalizePhrase(word));

export const sharesContentWord = (left: string, right: string, ignored: ReadonlySet<string>): boolean => {
  const rightWords = new Set(contentWordsOf(right, ignored));
  return contentWordsOf(left, ignored).some((word) => rightWords.has(word));
};
