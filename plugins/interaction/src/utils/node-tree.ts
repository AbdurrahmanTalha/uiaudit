import type { IUINode } from '@uiaudit/core';
import type { INodeTree } from '../types/index';

export const buildNodeTree = (nodes: IUINode[]): INodeTree => {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const children = new Map<string, IUINode[]>();

  for (const node of nodes) {
    if (node.parentId === null) {
      continue;
    }

    children.set(node.parentId, [...(children.get(node.parentId) ?? []), node]);
  }

  return { byId, children };
};

export const ancestorsOf = (node: IUINode, tree: INodeTree): IUINode[] => {
  const ancestors: IUINode[] = [];
  let parent = node.parentId === null ? undefined : tree.byId.get(node.parentId);

  while (parent) {
    ancestors.push(parent);
    parent = parent.parentId === null ? undefined : tree.byId.get(parent.parentId);
  }

  return ancestors;
};

export const descendantsOf = (node: IUINode, tree: INodeTree): IUINode[] => {
  const found: IUINode[] = [];
  const pending = [...(tree.children.get(node.id) ?? [])];

  while (pending.length > 0) {
    const next = pending.shift() as IUINode;

    found.push(next);
    pending.push(...(tree.children.get(next.id) ?? []));
  }

  return found;
};

export const parentOf = (node: IUINode, tree: INodeTree): IUINode | undefined =>
  node.parentId === null ? undefined : tree.byId.get(node.parentId);
