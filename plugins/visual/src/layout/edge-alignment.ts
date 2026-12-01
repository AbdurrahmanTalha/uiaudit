import type { IUINode } from '@uiaudit/core';
import { SUBPIXEL_EPSILON } from '../constants/index.js';
import type { IEdgeMisalignment, TEdge } from '../types/index.js';
import { overlapsHorizontally, overlapsVertically, rightEdge } from '../utils/index.js';

const EDGE_READERS: Record<TEdge, (node: IUINode) => number> = {
  left: (node) => node.box.x,
  right: rightEdge,
  top: (node) => node.box.y,
};

const isStacked = (first: IUINode, second: IUINode): boolean =>
  overlapsHorizontally(first, second) && !overlapsVertically(first, second);

const isSideBySide = (first: IUINode, second: IUINode): boolean =>
  overlapsVertically(first, second) && !overlapsHorizontally(first, second);

const comparableFor = (edge: TEdge): ((first: IUINode, second: IUINode) => boolean) =>
  edge === 'top' ? isSideBySide : isStacked;

const sameEdgeCount = (node: IUINode, siblings: readonly IUINode[], edge: TEdge): number =>
  siblings.filter((sibling) => Math.abs(EDGE_READERS[edge](sibling) - EDGE_READERS[edge](node)) < SUBPIXEL_EPSILON).length;

const isOffBy = (offset: number, min: number, max: number): boolean =>
  offset >= min - SUBPIXEL_EPSILON && offset <= max + SUBPIXEL_EPSILON && offset > SUBPIXEL_EPSILON;

const pickOddOne = (first: IUINode, second: IUINode, siblings: readonly IUINode[], edge: TEdge): [IUINode, IUINode] =>
  sameEdgeCount(first, siblings, edge) < sameEdgeCount(second, siblings, edge) ? [first, second] : [second, first];

const misalignedPairs = (siblings: readonly IUINode[], edge: TEdge, min: number, max: number): [IUINode, IUINode][] => {
  const comparable = comparableFor(edge);
  const read = EDGE_READERS[edge];
  return siblings.flatMap((first, index) =>
    siblings
      .slice(index + 1)
      .filter((second) => comparable(first, second) && isOffBy(Math.abs(read(first) - read(second)), min, max))
      .map((second) => pickOddOne(first, second, siblings, edge)),
  );
};

const mergeByNode = (pairs: [IUINode, IUINode][], edge: TEdge): IEdgeMisalignment[] => {
  const byNode = new Map<string, IEdgeMisalignment>();
  const read = EDGE_READERS[edge];
  for (const [odd, reference] of pairs) {
    const existing = byNode.get(odd.id);
    if (existing) {
      if (!existing.alignedWith.includes(reference) && read(reference) === existing.reference) existing.alignedWith.push(reference);
      continue;
    }
    byNode.set(odd.id, { edge, node: odd, reference: read(reference), offset: read(odd) - read(reference), alignedWith: [reference] });
  }
  return [...byNode.values()];
};

export const findEdgeMisalignments = (siblings: readonly IUINode[], min: number, max: number): IEdgeMisalignment[] =>
  (['left', 'right', 'top'] as TEdge[]).flatMap((edge) => mergeByNode(misalignedPairs(siblings, edge, min, max), edge));
