import type { IBox, IPageSnapshot, IUINode } from '@uiaudit/core';

export interface INavSignature {
  page: IPageSnapshot;
  node: IUINode;
  box: IBox;
  links: string[];
}

export interface INavComparison {
  tolerance: number;
  viewportWidth: number;
}
