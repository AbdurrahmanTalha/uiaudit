import type { TProductContext } from '@uiaudit/core';
import type { IDistinctGuard } from '../../types/index';
import { normalizeLooseTerm } from '../../utils/index';

const pairKey = (left: string, right: string): string => [left, right].sort().join('\u0000');

const distinctPairs = (context: TProductContext | null): Set<string> => {
  const pairs = new Set<string>();

  for (const group of context?.distinct ?? []) {
    const norms = group.map(normalizeLooseTerm);

    for (const [index, left] of norms.entries()) {
      for (const right of norms.slice(index + 1)) {
        pairs.add(pairKey(left, right));
      }
    }
  }

  return pairs;
};

export const createDistinctGuard = (context: TProductContext | null): IDistinctGuard => {
  const pairs = distinctPairs(context);

  return {
    conflicts: (left, right) => pairs.size > 0 && left.some((a) => right.some((b) => pairs.has(pairKey(a, b)))),
  };
};
