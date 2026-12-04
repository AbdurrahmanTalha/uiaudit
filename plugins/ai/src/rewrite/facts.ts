import type { TProductContext } from '@uiaudit/core';
import { CAPITALISED_WORD_PATTERN, DATE_PATTERNS, NUMBER_PATTERN, PRICE_PATTERN, SENTENCE_SPLIT_PATTERN } from '../constants/index.js';
import type { IFact, TFactKind } from '../types/index.js';
import { wordsOf } from './reading-level.js';

const matchesOf = (text: string, pattern: RegExp): string[] => [...text.matchAll(new RegExp(pattern.source, pattern.flags))].map((match) => match[0]);

const facts = (kind: TFactKind, values: string[]): IFact[] => [...new Set(values.map((value) => value.trim()))].map((value) => ({ kind, value }));

const namesIn = (text: string): string[] =>
  text
    .split(SENTENCE_SPLIT_PATTERN)
    .flatMap((sentence) => wordsOf(sentence).slice(1))
    .filter((word) => CAPITALISED_WORD_PATTERN.test(word));

const glossaryTermsIn = (text: string, context: TProductContext | null): string[] =>
  (context?.glossary ?? []).flatMap((entry) => [entry.term, entry.short, entry.abbreviation]).filter(
    (term): term is string => term !== undefined && containsWord(text, term),
  );

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const containsWord = (text: string, term: string): boolean => new RegExp(`(^|\\W)${escapeRegExp(term)}(\\W|$)`, 'i').test(text);

export const extractFacts = (text: string, context: TProductContext | null): IFact[] => [
  ...facts('price', matchesOf(text, PRICE_PATTERN)),
  ...facts('date', DATE_PATTERNS.flatMap((pattern) => matchesOf(text, pattern))),
  ...facts('number', matchesOf(text, NUMBER_PATTERN)),
  ...facts('name', namesIn(text)),
  ...facts('glossary', glossaryTermsIn(text, context)),
];

const normaliseNumber = (value: string): string => value.replace(/[,\s]/g, '');

const factSurvives = (fact: IFact, rewrite: string): boolean => {
  if (fact.kind === 'number' || fact.kind === 'price') return normaliseNumber(rewrite).includes(normaliseNumber(fact.value));
  if (fact.kind === 'date') return rewrite.toLowerCase().includes(fact.value.toLowerCase());
  return containsWord(rewrite, fact.value);
};

export const missingFacts = (original: string, rewrite: string, context: TProductContext | null): IFact[] =>
  extractFacts(original, context).filter((fact) => !factSurvives(fact, rewrite));
