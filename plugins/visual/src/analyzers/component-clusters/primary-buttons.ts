import type { IUINode } from '@uiaudit/core';
import {
  PRIMARY_AREA_RATIO,
  PRIMARY_DARK_MAX_LIGHTNESS,
  PRIMARY_MIN_ALPHA,
  PRIMARY_MIN_CHROMA,
} from '../../constants/index';
import { chromaOf, lightnessOf, parseColor } from '../../utils/index';

const area = (node: IUINode): number => node.box.w * node.box.h;

export const isFilledProminent = (node: IUINode): boolean => {
  const background = parseColor(node.styles.background);

  if (!background || background.alpha < PRIMARY_MIN_ALPHA) {
    return false;
  }

  return chromaOf(background.hex) >= PRIMARY_MIN_CHROMA || lightnessOf(background.hex) <= PRIMARY_DARK_MAX_LIGHTNESS;
};

export const selectPrimaryButtons = (buttons: readonly IUINode[]): IUINode[] => {
  const prominent = buttons.filter(isFilledProminent);
  const largest = Math.max(0, ...prominent.map(area));

  return prominent.filter((node) => area(node) >= largest * PRIMARY_AREA_RATIO);
};
