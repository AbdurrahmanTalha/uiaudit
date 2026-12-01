import type { IPageSnapshot } from '@uiaudit/core';
import { AXE_TARGETS_EXTRACTOR_ID, ID_SELECTOR_PATTERN } from '../constants/index.js';
import type { TAxeTargetMap } from '../types/index.js';

export const axeTargetKey = (target: string[]): string => target.join(' ');

const extractedTargets = (page: IPageSnapshot): TAxeTargetMap => page.ext[AXE_TARGETS_EXTRACTOR_ID] ?? {};

const nodeIdBySelector = (page: IPageSnapshot, selector: string): string | undefined =>
  page.nodes.find((node) => node.selector === selector)?.id;

const nodeIdByElementId = (page: IPageSnapshot, selector: string): string | undefined => {
  const elementId = ID_SELECTOR_PATTERN.exec(selector)?.[1];
  return elementId ? page.nodes.find((node) => node.attrs.id === elementId)?.id : undefined;
};

export const resolveAxeNodeId = (page: IPageSnapshot, target: string[]): string | undefined => {
  const key = axeTargetKey(target);
  return extractedTargets(page)[key] ?? nodeIdBySelector(page, key) ?? nodeIdByElementId(page, key);
};
