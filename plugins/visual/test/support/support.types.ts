import type { INodeStyles, IUINode } from '@uiaudit/core';

export type TNodeOverrides = Partial<Omit<IUINode, 'styles'>> & { styles?: Partial<INodeStyles> };

export interface IFakePageInput {
  pageId: string;
  nodes: IUINode[];
  viewport?: string;
  ext?: Record<string, unknown>;
}
