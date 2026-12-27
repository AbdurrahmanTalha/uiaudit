import type { TGlossaryEntry, TProductContext } from '@uiaudit/core';
import type { IClusterDraft, ISiteIndex } from '../../types/index';
import { groupOf, mostCommon, normalizeLooseTerm, normalizePhrase } from '../../utils/index';

const glossaryNorms = (entry: TGlossaryEntry): string[] =>
  [entry.term, entry.short, entry.abbreviation, ...entry.avoid]
    .filter((value): value is string => value !== undefined)
    .map(normalizeLooseTerm);

export const glossaryEntryFor = (
  norms: readonly string[],
  context: TProductContext | null,
): TGlossaryEntry | undefined =>
  (context?.glossary ?? []).find((entry) => glossaryNorms(entry).some((norm) => norms.includes(norm)));

const occurrenceCount = (index: ISiteIndex, norm: string): number => groupOf(index.terms, norm)?.length ?? 0;

const isAbbreviation = (index: ISiteIndex, norm: string): boolean =>
  groupOf(index.terms, norm)?.[0]?.kind === 'abbreviation';

const byPreference =
  (index: ISiteIndex) =>
  (a: string, b: string): number =>
    Number(isAbbreviation(index, a)) - Number(isAbbreviation(index, b)) ||
    b.split(' ').length - a.split(' ').length ||
    occurrenceCount(index, b) - occurrenceCount(index, a) ||
    a.localeCompare(b);

export const chooseCanonical = (
  draft: IClusterDraft,
  index: ISiteIndex,
  glossary: TGlossaryEntry | undefined,
): string => {
  if (glossary) {
    return normalizePhrase(glossary.term);
  }

  if (draft.canonical !== undefined) {
    return draft.canonical;
  }

  return [...draft.norms].sort(byPreference(index))[0] ?? '';
};

export const labelFor = (canonical: string, index: ISiteIndex, glossary: TGlossaryEntry | undefined): string => {
  if (glossary) {
    return glossary.term;
  }

  const surfaces = (groupOf(index.terms, canonical) ?? []).map((occurrence) => occurrence.text);
  const exact = surfaces.find((surface) => surface.toLowerCase() === canonical);

  return exact ?? mostCommon(surfaces) ?? canonical;
};
