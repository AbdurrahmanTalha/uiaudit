import type { IUINode } from '../types/index';

export const isDisabled = (node: IUINode): boolean =>
  'disabled' in node.attrs || node.attrs['aria-disabled'] === 'true';

export const isRendered = (node: IUINode): boolean => node.box.w > 0 && node.box.h > 0;
