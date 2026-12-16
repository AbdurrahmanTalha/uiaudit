import nlp from 'compromise';
import {
  ABBREVIATION_FREE_ROLES,
  ABBREVIATION_PATTERN,
  ACTION_VERBS,
  ACTIONABLE_ROLES,
  EXCLUDED_NOUN_TAGS,
  FORMAT_TOKEN_NEIGHBOURS,
  MAX_PHRASE_WORDS,
  UPPERCASE_TEXT_RATIO,
} from '../constants/index';
import type { ICompromiseMatch, ICompromiseTerm, IExtractedTerm } from '../types/index';
import { stripEdgePunctuation, wordsOf } from './text';

export const isMostlyUppercase = (text: string): boolean => {
  const letters = wordsOf(text).filter((word) => /\p{L}/u.test(word));

  if (letters.length < 2) {
    return false;
  }

  const shouting = letters.filter((word) => word === word.toUpperCase() && /\p{Lu}/u.test(word));

  return shouting.length / letters.length >= UPPERCASE_TEXT_RATIO;
};

const isFormatToken = (text: string, start: number, end: number): boolean =>
  FORMAT_TOKEN_NEIGHBOURS.has(text.charAt(start - 1)) || FORMAT_TOKEN_NEIGHBOURS.has(text.charAt(end));

export const extractAbbreviations = (text: string, role: string): IExtractedTerm[] => {
  if (isMostlyUppercase(text) || ABBREVIATION_FREE_ROLES.has(role)) {
    return [];
  }

  const matches = [...text.matchAll(ABBREVIATION_PATTERN)].filter(
    (match) => !isFormatToken(text, match.index ?? 0, (match.index ?? 0) + match[0].length),
  );

  return matches.map((match) => ({
    text: match[0],
    offset: match.index ?? 0,
    kind: 'abbreviation' as const,
  }));
};

const isNounTerm = (term: ICompromiseTerm): boolean =>
  term.tags.includes('Noun') && !EXCLUDED_NOUN_TAGS.some((tag) => term.tags.includes(tag));

const breaksBefore = (term: ICompromiseTerm): boolean => /[^\s-]/.test(term.pre);

const breaksAfter = (term: ICompromiseTerm): boolean => /[^\s-]/.test(term.post);

const nounRuns = (terms: ICompromiseTerm[]): ICompromiseTerm[][] => {
  const runs: ICompromiseTerm[][] = [];
  let current: ICompromiseTerm[] = [];

  const flush = (): void => {
    if (current.length > 0) {
      runs.push(current);
    }

    current = [];
  };

  for (const term of terms) {
    if (!isNounTerm(term) || breaksBefore(term)) {
      flush();
    }

    if (isNounTerm(term)) {
      current.push(term);
    }

    if (breaksAfter(term)) {
      flush();
    }
  }

  flush();

  return runs;
};

const withoutLeadingVerb = (run: ICompromiseTerm[], text: string, role: string): ICompromiseTerm[] => {
  const [first, ...rest] = run;
  const startsUnit = first !== undefined && text.slice(0, first.offset.start).trim() === '';
  const isVerb = first !== undefined && ACTION_VERBS.has(first.text.toLowerCase());

  return startsUnit && isVerb && ACTIONABLE_ROLES.has(role) ? rest : run;
};

const toPhrase = (run: ICompromiseTerm[], text: string): IExtractedTerm | null => {
  const first = run[0];
  const last = run[run.length - 1];

  if (!first || !last || run.length > MAX_PHRASE_WORDS) {
    return null;
  }

  const raw = text.slice(first.offset.start, last.offset.start + last.offset.length);
  const phrase = stripEdgePunctuation(raw);

  if (!/\p{L}{2,}/u.test(phrase)) {
    return null;
  }

  return { text: phrase, offset: first.offset.start, kind: 'phrase' };
};

export const extractNounPhrases = (text: string, role: string): IExtractedTerm[] => {
  const matches = nlp(text).nouns().json({ offset: true }) as ICompromiseMatch[];

  return matches
    .flatMap((match) => nounRuns(match.terms))
    .map((run) => withoutLeadingVerb(run, text, role))
    .map((run) => toPhrase(run, text))
    .filter((term): term is IExtractedTerm => term !== null);
};

export const extractTerms = (text: string, role: string): IExtractedTerm[] =>
  [...extractNounPhrases(text, role), ...extractAbbreviations(text, role)].sort((a, b) => a.offset - b.offset);
