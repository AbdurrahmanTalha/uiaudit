import type { IAxeTargetLookup, TAxeTargetMap } from '../types/index.js';

export const mapAxeTargetsInPage = (lookup: IAxeTargetLookup): TAxeTargetMap => {
  const nodeIdByElement = new Map<Element, string>();
  for (const node of lookup.nodes) {
    try {
      const element = document.querySelector(node.selector);
      if (element && !nodeIdByElement.has(element)) nodeIdByElement.set(element, node.id);
    } catch {
      continue;
    }
  }
  const mapped: TAxeTargetMap = {};
  for (const target of lookup.targets) {
    try {
      let element: Element | null = document.querySelector(target);
      while (element && !nodeIdByElement.has(element)) element = element.parentElement;
      const nodeId = element ? nodeIdByElement.get(element) : undefined;
      if (nodeId) mapped[target] = nodeId;
    } catch {
      continue;
    }
  }
  return mapped;
};
