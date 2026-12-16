import type { IAxeTargetLookup, TAxeTargetMap } from '../types/index';

export const mapAxeTargetsInPage = (lookup: IAxeTargetLookup): TAxeTargetMap => {
  const findElement = (selector: string): Element | null => {
    try {
      return document.querySelector(selector);
    } catch {
      return null;
    }
  };

  const nodeIdByElement = new Map<Element, string>();

  for (const node of lookup.nodes) {
    const element = findElement(node.selector);

    if (element && !nodeIdByElement.has(element)) {
      nodeIdByElement.set(element, node.id);
    }
  }

  const closestNodeId = (start: Element | null): string | undefined => {
    let element = start;

    while (element && !nodeIdByElement.has(element)) {
      element = element.parentElement;
    }

    return element ? nodeIdByElement.get(element) : undefined;
  };

  const mapped: TAxeTargetMap = {};

  for (const target of lookup.targets) {
    const nodeId = closestNodeId(findElement(target));

    if (nodeId) {
      mapped[target] = nodeId;
    }
  }

  return mapped;
};
