import type { IConceptCluster, IPagePositions, ISiteIndex, ITextPosition } from '../../types/index';
import { groupOf } from '../../utils/index';

const push = (map: Map<string, ITextPosition[]>, pageId: string, position: ITextPosition): void => {
  map.set(pageId, [...(map.get(pageId) ?? []), position]);
};

export const pagePositions = (cluster: IConceptCluster, index: ISiteIndex): IPagePositions => {
  const canonical = cluster.canonical ?? '';
  const positions: IPagePositions = { fullTerm: new Map(), definitions: new Map() };

  for (const occurrence of groupOf(cluster.variants, canonical)) {
    push(positions.fullTerm, occurrence.pageId, occurrence);
  }

  for (const definition of index.definitions) {
    if (definition.phraseNorm === canonical) {
      push(positions.fullTerm, definition.pageId, definition);
    }

    if (Object.hasOwn(cluster.variants, definition.abbreviationNorm)) {
      push(positions.definitions, definitionKey(definition.pageId, definition.abbreviationNorm), definition);
    }
  }

  return positions;
};

export const isBefore = (earlier: ITextPosition, later: ITextPosition): boolean =>
  earlier.order < later.order || (earlier.order === later.order && earlier.offset < later.offset);

export const hasPositionBefore = (positions: ITextPosition[] | undefined, target: ITextPosition): boolean =>
  (positions ?? []).some((position) => isBefore(position, target));

export const definitionKey = (pageId: string, norm: string): string => `${pageId}\u0000${norm}`;
