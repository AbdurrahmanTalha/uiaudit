import type { TAgreementKeysFn } from '../types/index.js';
import { uniqueKeys } from './agreement.js';

const isContainer = (value: unknown): value is Record<string, unknown> | unknown[] => value !== null && typeof value === 'object';

interface IPruneScope {
  root: unknown;
  keysOf: TAgreementKeysFn;
  agreed: Set<string>;
}

const lostKeys = (scope: IPruneScope, before: string[]): string[] => {
  const after = new Set(uniqueKeys(scope.keysOf, scope.root));
  return before.filter((key) => !after.has(key));
};

const shouldDrop = (lost: string[], agreed: Set<string>): boolean => lost.length > 0 && lost.every((key) => !agreed.has(key));

const pruneArray = (items: unknown[], scope: IPruneScope): void => {
  let index = 0;
  while (index < items.length) {
    const before = uniqueKeys(scope.keysOf, scope.root);
    const [removed] = items.splice(index, 1);
    if (shouldDrop(lostKeys(scope, before), scope.agreed)) continue;
    items.splice(index, 0, removed);
    pruneNode(removed, scope);
    index += 1;
  }
};

const pruneNode = (value: unknown, scope: IPruneScope): void => {
  if (!isContainer(value)) return;
  if (Array.isArray(value)) {
    pruneArray(value, scope);
    return;
  }
  for (const child of Object.values(value)) pruneNode(child, scope);
};

export const pruneDisagreed = <T>(value: T, keysOf: TAgreementKeysFn, agreed: Set<string>): T => {
  const root = structuredClone(value);
  pruneNode(root, { root, keysOf, agreed });
  return root;
};
