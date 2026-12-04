import type { INodeStyles } from '@uiaudit/core';
import type { IUiauditWindow } from '../types/index.js';

export function readStylesBySelector(selector: string): INodeStyles | null {
  const element = document.querySelector(selector);
  const helpers = (window as unknown as IUiauditWindow).__uiaudit;
  return element && helpers ? helpers.readStyles(element) : null;
}
