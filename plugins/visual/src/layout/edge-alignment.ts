import type { IUINode } from '@uiaudit/core';
import { ALIGNMENT_EDGES, SUBPIXEL_EPSILON } from '../constants/index';
import type { IEdgeMisalignment, TEdge } from '../types/index';
import { overlapsHorizontally, overlapsVertically } from '../utils/index';

const readEdge = (node: IUINode, edge: TEdge): number => {
  if (edge === 'top') {
    return node.box.y;
  }

  return edge === 'left' ? node.box.x : node.box.x + node.box.w;
};

const isStacked = (first: IUINode, second: IUINode): boolean =>
  overlapsHorizontally(first, second) && !overlapsVertically(first, second);

const isSideBySide = (first: IUINode, second: IUINode): boolean =>
  overlapsVertically(first, second) && !overlapsHorizontally(first, second);

const comparableFor = (edge: TEdge): ((first: IUINode, second: IUINode) => boolean) =>
  edge === 'top' ? isSideBySide : isStacked;

const sameEdgeCount = (node: IUINode, siblings: readonly IUINode[], edge: TEdge): number =>
  siblings.filter((sibling) => Math.abs(readEdge(sibling, edge) - readEdge(node, edge)) < SUBPIXEL_EPSILON).length;

const isOffBy = (offset: number, min: number, max: number): boolean =>
  offset >= min - SUBPIXEL_EPSILON && offset <= max + SUBPIXEL_EPSILON && offset > SUBPIXEL_EPSILON;

const pickOddOne = (first: IUINode, second: IUINode, siblings: readonly IUINode[], edge: TEdge): [IUINode, IUINode] =>
  sameEdgeCount(first, siblings, edge) < sameEdgeCount(second, siblings, edge) ? [first, second] : [second, first];

const misalignedPairs = (siblings: readonly IUINode[], edge: TEdge, min: number, max: number): [IUINode, IUINode][] => {
  const comparable = comparableFor(edge);

  return siblings.flatMap((first, index) =>
    siblings
      .slice(index + 1)
      .filter(
        (second) =>
          comparable(first, second) && isOffBy(Math.abs(readEdge(first, edge) - readEdge(second, edge)), min, max),
      )
      .map((second) => pickOddOne(first, second, siblings, edge)),
  );
};

const mergeByNode = (pairs: [IUINode, IUINode][], edge: TEdge): IEdgeMisalignment[] => {
  const byNode = new Map<string, IEdgeMisalignment>();

  for (const [odd, reference] of pairs) {
    const existing = byNode.get(odd.id);

    if (existing) {
      if (!existing.alignedWith.includes(reference) && readEdge(reference, edge) === existing.reference) {
        existing.alignedWith.push(reference);
      }

      continue;
    }

    byNode.set(odd.id, {
      edge,
      node: odd,
      reference: readEdge(reference, edge),
      offset: readEdge(odd, edge) - readEdge(reference, edge),
      alignedWith: [reference],
    });
  }

  return [...byNode.values()];
};

export const findEdgeMisalignments = (siblings: readonly IUINode[], min: number, max: number): IEdgeMisalignment[] =>
  ALIGNMENT_EDGES.flatMap((edge) => mergeByNode(misalignedPairs(siblings, edge, min, max), edge));
