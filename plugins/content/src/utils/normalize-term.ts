import nlp from 'compromise';
import { POSSESSIVE_SUFFIX_PATTERN } from '../constants/index';
import type { TTermKind } from '../types/index';
import { normalizeSpacing } from './text';

const singularCache = new Map<string, string>();

const computeSingular = (word: string): string => {
  if (word.length <= 3 || !/[a-z]s$/i.test(word)) {
    return word;
  }

  const tagged = nlp(word);

  tagged.tag('Noun');

  const singular = tagged.nouns().toSingular().text().toLowerCase();

  return singular || word;
};

export const singularize = (word: string): string => {
  const cached = singularCache.get(word);

  if (cached !== undefined) {
    return cached;
  }

  const singular = computeSingular(word);

  singularCache.set(word, singular);

  return singular;
};

export const normalizeAbbreviation = (text: string): string => text.replace(/s$/, '').toUpperCase();

export const normalizePhrase = (text: string): string => {
  const words = normalizeSpacing(text.toLowerCase()).replace(POSSESSIVE_SUFFIX_PATTERN, '').split(' ');
  const last = words.pop() ?? '';

  return [...words, singularize(last)].join(' ').trim();
};

export const normalizeTerm = (text: string, kind: TTermKind): string =>
  kind === 'abbreviation' ? normalizeAbbreviation(text) : normalizePhrase(text);

export const normalizeLooseTerm = (text: string): string =>
  /^[A-Z]{2,6}s?$/.test(text.trim()) ? normalizeAbbreviation(text.trim()) : normalizePhrase(text);

export const compactForm = (norm: string): string => norm.replace(/[^\p{L}\p{N}]/gu, '');
