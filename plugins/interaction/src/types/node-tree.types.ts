import type { IUINode } from '@uiaudit/core';

export interface INodeTree {
  byId: Map<string, IUINode>;
  children: Map<string, IUINode[]>;
}
