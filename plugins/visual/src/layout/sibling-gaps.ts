import type { IUINode } from '@uiaudit/core';
import { GAP_AXES } from '../constants/index';
import type { ISiblingGap, IUnevenGap } from '../types/index';
import {
  bottomEdge,
  classSignature,
  countOf,
  modeOf,
  overlapsHorizontally,
  overlapsVertically,
  rightEdge,
} from '../utils/index';

const dominantSignature = (siblings: readonly IUINode[]): string | undefined => modeOf(siblings.map(classSignature));

const gapBetween = (before: IUINode, after: IUINode): ISiblingGap | null => {
  if (overlapsVertically(before, after) && after.box.x >= rightEdge(before) - 1) {
    return { axis: 'horizontal', before, after, size: Math.round(after.box.x - rightEdge(before)) };
  }

  if (overlapsHorizontally(before, after) && after.box.y >= bottomEdge(before) - 1) {
    return { axis: 'vertical', before, after, size: Math.round(after.box.y - bottomEdge(before)) };
  }

  return null;
};

export const listSiblingGaps = (siblings: readonly IUINode[], minSiblings: number): ISiblingGap[] => {
  const signature = dominantSignature(siblings);
  const members = siblings.filter((sibling) => classSignature(sibling) === signature);

  if (members.length < minSiblings) {
    return [];
  }

  return siblings.slice(1).flatMap((after, index) => {
    const before = siblings[index]!;

    if (classSignature(before) !== signature || classSignature(after) !== signature) {
      return [];
    }

    const gap = gapBetween(before, after);

    return gap ? [gap] : [];
  });
};

const expectedGap = (sizes: readonly number[], preferred: (sizes: number[]) => number): number => {
  const mode = modeOf(sizes)!;
  const modeCount = countOf(sizes, mode);
  const tied = [...new Set(sizes)].filter((size) => countOf(sizes, size) === modeCount);

  return tied.length === 1 ? mode : preferred(tied);
};

const unevenOnAxis = (
  gaps: readonly ISiblingGap[],
  tolerance: number,
  preferred: (sizes: number[]) => number,
): IUnevenGap[] => {
  if (gaps.length < 2) {
    return [];
  }

  const expected = expectedGap(
    gaps.map((gap) => gap.size),
    preferred,
  );

  return gaps.filter((gap) => Math.abs(gap.size - expected) > tolerance).map((gap) => ({ gap, expected }));
};

export const findUnevenGaps = (
  gaps: readonly ISiblingGap[],
  tolerance: number,
  preferred: (sizes: number[]) => number,
): IUnevenGap[] =>
  GAP_AXES.flatMap((axis) =>
    unevenOnAxis(
      gaps.filter((gap) => gap.axis === axis),
      tolerance,
      preferred,
    ),
  );
