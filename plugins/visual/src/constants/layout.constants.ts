import type { IUINode } from '@uiaudit/core';
import type { TEdge, TGapAxis } from '../types/index.js';

export const ALIGNMENT_EDGES: TEdge[] = ['left', 'right', 'top'];
export const GAP_AXES: TGapAxis[] = ['horizontal', 'vertical'];
export const EDGE_READERS: Record<TEdge, (node: IUINode) => number> = {
  left: (node) => node.box.x,
  right: (node) => node.box.x + node.box.w,
  top: (node) => node.box.y,
};
