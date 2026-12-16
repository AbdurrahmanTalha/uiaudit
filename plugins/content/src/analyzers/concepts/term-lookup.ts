import type { IDestinationLink, ISiteIndex, ITermOccurrence } from '../../types/index';
import { destinationKey, isFollowableDestination } from '../../utils/index';

const wordCount = (occurrence: ITermOccurrence): number => occurrence.norm.split(' ').length;

const preferHead = (best: ITermOccurrence | undefined, candidate: ITermOccurrence): ITermOccurrence => {
  if (!best) {
    return candidate;
  }

  if (candidate.kind !== best.kind) {
    return candidate.kind === 'phrase' ? candidate : best;
  }

  return wordCount(candidate) >= wordCount(best) ? candidate : best;
};

export const occurrencesByUnit = (index: ISiteIndex): Map<string, ITermOccurrence[]> => {
  const byUnit = new Map<string, ITermOccurrence[]>();

  for (const occurrence of Object.values(index.terms).flat()) {
    byUnit.set(occurrence.unitId, [...(byUnit.get(occurrence.unitId) ?? []), occurrence]);
  }

  return byUnit;
};

export const headTermOf = (
  byUnit: Map<string, ITermOccurrence[]>,
  unitId: string | null,
): ITermOccurrence | undefined =>
  unitId === null ? undefined : (byUnit.get(unitId) ?? []).reduce<ITermOccurrence | undefined>(preferHead, undefined);

export const destinationLinks = (index: ISiteIndex): IDestinationLink[] => {
  const actionLinks = Object.entries(index.actions).flatMap(([key, labels]) =>
    labels.map((label) => ({ key, unitId: label.unitId, pageId: label.pageId })),
  );

  const navLinks = Object.values(index.nav).flatMap((nav) =>
    nav.items
      .filter((item) => isFollowableDestination(item.destination))
      .map((item) => ({ key: destinationKey(item.destination ?? ''), unitId: item.unitId, pageId: nav.pageId })),
  );

  return [...actionLinks, ...navLinks];
};
