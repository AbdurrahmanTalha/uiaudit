import type { IUINode } from '@uiaudit/core';

export interface IScoredAction {
  node: IUINode;
  score: number;
}

export interface IPrimaryActionVerdict {
  candidates: IUINode[];
  dominant: IUINode[];
  labels: string[];
}
