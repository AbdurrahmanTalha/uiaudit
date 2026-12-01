import type { IUINode } from '@uiaudit/core';

export type TEdge = 'left' | 'right' | 'top';
export type TGapAxis = 'horizontal' | 'vertical';

export interface IEdgeMisalignment {
  edge: TEdge;
  node: IUINode;
  reference: number;
  offset: number;
  alignedWith: IUINode[];
}

export interface ISiblingGap {
  axis: TGapAxis;
  before: IUINode;
  after: IUINode;
  size: number;
}

export interface IUnevenGap {
  gap: ISiblingGap;
  expected: number;
}
