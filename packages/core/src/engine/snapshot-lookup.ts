import type { IAuditSession, IPageSnapshot, ITextUnit, IUINode } from '../types/index';

const nodeIndexes = new WeakMap<IPageSnapshot, Map<string, IUINode>>();
const textIndexes = new WeakMap<IPageSnapshot, Map<string, ITextUnit>>();

const indexById = <T extends { id: string }>(items: T[]): Map<string, T> =>
  new Map(items.map((item) => [item.id, item]));

export const pageNodeIndex = (page: IPageSnapshot): Map<string, IUINode> => {
  const cached = nodeIndexes.get(page);

  if (cached) {
    return cached;
  }

  const index = indexById(page.nodes);

  nodeIndexes.set(page, index);

  return index;
};

const pageTextIndex = (page: IPageSnapshot): Map<string, ITextUnit> => {
  const cached = textIndexes.get(page);

  if (cached) {
    return cached;
  }

  const index = indexById(page.text);

  textIndexes.set(page, index);

  return index;
};

export const findNode = (session: IAuditSession, page: IPageSnapshot | null, id: string): IUINode | undefined =>
  (page ? pageNodeIndex(page).get(id) : undefined) ?? session.node(id);

export const findText = (session: IAuditSession, page: IPageSnapshot | null, id: string): ITextUnit | undefined =>
  (page ? pageTextIndex(page).get(id) : undefined) ?? session.text(id);

export const ancestorsAndSelf = (page: IPageSnapshot, node: IUINode): IUINode[] => {
  const index = pageNodeIndex(page);
  const chain: IUINode[] = [];
  let current: IUINode | undefined = node;

  while (current && !chain.includes(current)) {
    chain.push(current);
    current = current.parentId ? index.get(current.parentId) : undefined;
  }

  return chain;
};
