import type { IUINode } from '@uiaudit/core';
import { CLUSTER_ROLES, COMPONENT_ATTRIBUTE, SEPARATELY_CLUSTERED_TAGS } from '../../constants/index';

export const clusterRoleOf = (node: IUINode): string | null => {
  const declared = node.attrs[COMPONENT_ATTRIBUTE];

  if (declared) {
    return declared;
  }

  if (node.role && CLUSTER_ROLES.includes(node.role)) {
    return node.role;
  }

  return null;
};

export const clusterKeyOf = (node: IUINode): string | null => {
  const declared = node.attrs[COMPONENT_ATTRIBUTE];

  if (declared) {
    return `component:${declared}`;
  }

  const role = clusterRoleOf(node);

  if (role === null) {
    return null;
  }

  return SEPARATELY_CLUSTERED_TAGS.includes(node.tag) ? `${role}:${node.tag}` : role;
};
