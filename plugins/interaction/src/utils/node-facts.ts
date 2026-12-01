import type { IUINode } from '@uiaudit/core';
import { MAX_LABEL_PREVIEW } from '../constants/index.js';

export const isDisabled = (node: IUINode): boolean =>
  'disabled' in node.attrs || node.attrs['aria-disabled'] === 'true';

export const isRendered = (node: IUINode): boolean => node.box.w > 0 && node.box.h > 0;

export const truncateLabel = (text: string): string =>
  text.length > MAX_LABEL_PREVIEW ? `${text.slice(0, MAX_LABEL_PREVIEW - 1)}…` : text;

export const describeNode = (node: IUINode): string => {
  const kind = node.role ?? node.tag;
  const label = truncateLabel(node.text.trim());
  return label ? `${kind} "${label}"` : `${kind} <${node.tag}>`;
};

export const normalizeLabel = (text: string): string => text.trim().replace(/\s+/g, ' ').toLowerCase();
