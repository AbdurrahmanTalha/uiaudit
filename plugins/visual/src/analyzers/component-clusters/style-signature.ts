import type { IUINode } from '@uiaudit/core';
import { STYLE_PROPERTIES, STYLE_PROPERTY_LABELS } from '../../constants/index';
import type { TStyleProperty, TStyleSignature } from '../../types/index';
import { firstRadiusPx, formatPx } from '../../utils/index';

const paddingText = (padding: IUINode['styles']['padding']): string => {
  const [top, right, bottom, left] = padding.map(formatPx);

  if (top === bottom && right === left) {
    return top === right ? `${top}` : `${top} ${right}`;
  }

  return `${top} ${right} ${bottom} ${left}`;
};

export const styleSignatureOf = (node: IUINode): TStyleSignature => ({
  height: formatPx(Math.round(node.box.h)),
  radius: formatPx(firstRadiusPx(node.styles.borderRadius)),
  padding: paddingText(node.styles.padding),
  fontSize: formatPx(node.styles.fontSize),
  fontWeight: String(node.styles.fontWeight),
  borderWidth: formatPx(node.styles.borderWidth),
});

export const signatureKey = (signature: TStyleSignature): string =>
  STYLE_PROPERTIES.map((property) => signature[property]).join('|');

export const differingProperties = (from: TStyleSignature, to: TStyleSignature): TStyleProperty[] =>
  STYLE_PROPERTIES.filter((property) => from[property] !== to[property]);

export const describeSignatureDiff = (from: TStyleSignature, to: TStyleSignature): string =>
  differingProperties(from, to)
    .map((property) => `${STYLE_PROPERTY_LABELS[property]} ${from[property]} → ${to[property]}`)
    .join(', ');
