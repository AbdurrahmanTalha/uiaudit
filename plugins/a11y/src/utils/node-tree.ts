import type { IUINode } from '@uiaudit/core';

export const ancestorsOf = (node: IUINode, byId: ReadonlyMap<string, IUINode>): IUINode[] => {
  const ancestors: IUINode[] = [];
  let parent = node.parentId === null ? undefined : byId.get(node.parentId);

  while (parent) {
    ancestors.push(parent);
    parent = parent.parentId === null ? undefined : byId.get(parent.parentId);
  }

  return ancestors;
};

export const describeNode = (node: IUINode): string => {
  const label = node.text.trim();

  return label ? `${node.role ?? node.tag} "${label.slice(0, 40)}"` : `${node.role ?? node.tag} <${node.tag}>`;
};
