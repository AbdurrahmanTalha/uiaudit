import type { TProductContext } from '@uiaudit/core';
import { EMPTY_WORD_SET, GENERIC_TERMS, LINK_ROLES } from '../../constants/index';
import type { IConceptEvidence, ISiteIndex, ITermOccurrence, TEvidenceKind } from '../../types/index';
import {
  compactForm,
  countBy,
  isAbbreviationOf,
  isShortenedForm,
  normalizeLooseTerm,
  normalizePhrase,
  sharesContentWord,
} from '../../utils/index';
import { destinationLinks, headTermOf, occurrencesByUnit } from './term-lookup';

const edge = (a: string, b: string, kind: TEvidenceKind): IConceptEvidence => ({ a, b, kind });

const isUsable = (norm: string | undefined): norm is string => norm !== undefined && !GENERIC_TERMS.has(norm);

const phraseNorms = (index: ISiteIndex): string[] =>
  Object.entries(index.terms)
    .filter(([, occurrences]) => occurrences[0]?.kind === 'phrase')
    .map(([norm]) => norm);

const abbreviationNorms = (index: ISiteIndex): string[] =>
  Object.entries(index.terms)
    .filter(([, occurrences]) => occurrences[0]?.kind === 'abbreviation')
    .map(([norm]) => norm);

const definedInlineEvidence = (index: ISiteIndex): IConceptEvidence[] =>
  index.definitions.map((definition) => edge(definition.phraseNorm, definition.abbreviationNorm, 'defined-inline'));

const abbreviationEvidence = (index: ISiteIndex): IConceptEvidence[] => {
  const phrases = phraseNorms(index).filter((norm) => norm.includes(' '));

  return abbreviationNorms(index).flatMap((abbreviation) =>
    phrases
      .filter((phrase) => isAbbreviationOf(abbreviation, phrase))
      .map((phrase) => edge(phrase, abbreviation, 'abbreviation')),
  );
};

const sameDestinationEvidence = (index: ISiteIndex, byUnit: Map<string, ITermOccurrence[]>): IConceptEvidence[] =>
  [...countBy(destinationLinks(index), (link) => link.key).values()].flatMap((links) => {
    const heads = [...new Set(links.map((link) => headTermOf(byUnit, link.unitId)?.norm).filter(isUsable))];
    const [first, ...rest] = heads;

    return first === undefined ? [] : rest.map((other) => edge(first, other, 'same-destination'));
  });

const areNamesOfSamePage = (label: string, heading: string): boolean =>
  sharesContentWord(label, heading, EMPTY_WORD_SET) ||
  isAbbreviationOf(label, heading) ||
  isAbbreviationOf(heading, label);

const titleEvidenceFor = (
  index: ISiteIndex,
  byUnit: Map<string, ITermOccurrence[]>,
  unitId: string,
  key: string,
  pageId: string,
): IConceptEvidence[] => {
  const target = index.pages.find((page) => page.urlKey === key);

  if (!target || target.pageId === pageId) {
    return [];
  }

  const label = headTermOf(byUnit, unitId);
  const heading = headTermOf(byUnit, target.headingUnitId) ?? headTermOf(byUnit, target.titleUnitId);

  if (!label || !heading || !isUsable(label.norm) || !isUsable(heading.norm) || label.norm === heading.norm) {
    return [];
  }

  return areNamesOfSamePage(label.text, heading.text) ? [edge(heading.norm, label.norm, 'title-vs-label')] : [];
};

const titleVsLabelEvidence = (index: ISiteIndex, byUnit: Map<string, ITermOccurrence[]>): IConceptEvidence[] =>
  destinationLinks(index)
    .filter((link) =>
      (byUnit.get(link.unitId) ?? []).some(
        (occurrence) => LINK_ROLES.has(occurrence.role) || occurrence.role === 'button',
      ),
    )
    .flatMap((link) => titleEvidenceFor(index, byUnit, link.unitId, link.key, link.pageId));

const glossaryEvidence = (index: ISiteIndex, context: TProductContext | null): IConceptEvidence[] =>
  (context?.glossary ?? []).flatMap((entry) => {
    const term = normalizePhrase(entry.term);

    const related = [entry.short, entry.abbreviation]
      .filter((value): value is string => value !== undefined)
      .map(normalizeLooseTerm);

    return related.filter((norm) => Object.hasOwn(index.terms, norm)).map((norm) => edge(term, norm, 'glossary'));
  });

const shortenedEvidence = (index: ISiteIndex): IConceptEvidence[] => {
  const phrases = phraseNorms(index);
  const known = new Set(phrases);

  return phrases.flatMap((full) => {
    const words = full.split(' ');

    return words
      .slice(1)
      .map((_, start) => words.slice(start + 1).join(' '))
      .filter((short) => known.has(short) && isUsable(short) && isShortenedForm(short, full))
      .map((short) => edge(full, short, 'shortened'));
  });
};

const spellingEvidence = (index: ISiteIndex): IConceptEvidence[] =>
  [...countBy(phraseNorms(index), compactForm).values()].flatMap(([first, ...rest]) =>
    first === undefined ? [] : rest.map((other) => edge(first, other, 'spelling')),
  );

const withoutSelfLoops = (evidence: IConceptEvidence[]): IConceptEvidence[] =>
  evidence.filter((item) => item.a !== item.b && isUsable(item.a) && isUsable(item.b));

export const collectEvidence = (index: ISiteIndex, context: TProductContext | null): IConceptEvidence[] => {
  const byUnit = occurrencesByUnit(index);

  return withoutSelfLoops([
    ...definedInlineEvidence(index),
    ...abbreviationEvidence(index),
    ...sameDestinationEvidence(index, byUnit),
    ...titleVsLabelEvidence(index, byUnit),
    ...glossaryEvidence(index, context),
    ...shortenedEvidence(index),
    ...spellingEvidence(index),
  ]);
};
