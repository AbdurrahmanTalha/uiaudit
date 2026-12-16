import type { IAuditSession, IPageSnapshot, IUINode } from '@uiaudit/core';
import { INLINE_DISPLAY, OUT_OF_FLOW_POSITIONS } from '../constants/index';

export const allSnapshots = (session: IAuditSession): IPageSnapshot[] => [
  ...session.pages,
  ...session.flows.flatMap((flow) => flow.steps.map((step) => step.snapshot)),
];

export const hasSize = (node: IUINode): boolean => node.box.w > 0 && node.box.h > 0;

export const isLaidOutBox = (node: IUINode): boolean =>
  hasSize(node) &&
  node.styles.display !== INLINE_DISPLAY &&
  node.styles.display !== 'contents' &&
  !OUT_OF_FLOW_POSITIONS.includes(node.styles.position);

export const childrenByParent = (nodes: readonly IUINode[]): Map<string, IUINode[]> => {
  const groups = new Map<string, IUINode[]>();

  for (const node of nodes) {
    if (node.parentId === null) {
      continue;
    }

    const siblings = groups.get(node.parentId) ?? [];

    siblings.push(node);
    groups.set(node.parentId, siblings);
  }

  return groups;
};

export const classSignature = (node: IUINode): string =>
  `${node.tag}.${(node.attrs.class ?? '').split(/\s+/).filter(Boolean).sort().join('.')}`;

export const rightEdge = (node: IUINode): number => node.box.x + node.box.w;

export const bottomEdge = (node: IUINode): number => node.box.y + node.box.h;

export const overlapsVertically = (first: IUINode, second: IUINode): boolean =>
  first.box.y < bottomEdge(second) && second.box.y < bottomEdge(first);

export const overlapsHorizontally = (first: IUINode, second: IUINode): boolean =>
  first.box.x < rightEdge(second) && second.box.x < rightEdge(first);

export const describeNode = (node: IUINode): string => {
  const label = node.text.trim().slice(0, 30);

  return label ? `${node.tag} "${label}"` : node.tag;
};
