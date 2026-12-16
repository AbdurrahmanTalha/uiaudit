import type { IAuditSession, IUINode } from '@uiaudit/core';
import { CENTERING_MARGIN_MIN } from '../../constants/index';
import type { IValueSample } from '../../types/index';
import { allSnapshots, colorKey, firstRadiusPx, parseColor, primaryFontFamily } from '../../utils/index';

const sample = <T>(node: IUINode, value: T): IValueSample<T> => ({ value, nodeId: node.id, pageId: node.pageId });

const hasText = (node: IUINode): boolean => node.text.trim().length > 0;

const allNodes = (session: IAuditSession): IUINode[] => allSnapshots(session).flatMap((snapshot) => snapshot.nodes);

const visibleColorKey = (value: string): string | null => {
  const parsed = parseColor(value);

  return parsed && parsed.alpha > 0 ? colorKey(parsed) : null;
};

const nodeColors = (node: IUINode): string[] => {
  const candidates = [
    hasText(node) ? node.styles.color : null,
    node.styles.background,
    node.styles.borderWidth > 0 ? node.styles.borderColor : null,
  ];

  return candidates.flatMap((value) => {
    const key = value ? visibleColorKey(value) : null;

    return key ? [key] : [];
  });
};

export const isCenteringMargin = (node: IUINode): boolean => {
  const [, right, , left] = node.styles.margin;

  return left === right && left >= CENTERING_MARGIN_MIN;
};

export const spacingValuesOf = (node: IUINode): number[] => {
  const [top, right, bottom, left] = node.styles.margin;
  const margins = isCenteringMargin(node) ? [top, bottom] : [top, right, bottom, left];

  return [...node.styles.padding, ...margins, node.styles.gap].filter((value) => value > 0);
};

export const collectColorSamples = (session: IAuditSession): IValueSample<string>[] =>
  allNodes(session).flatMap((node) => nodeColors(node).map((key) => sample(node, key)));

export const collectFontSizeSamples = (session: IAuditSession): IValueSample<number>[] =>
  allNodes(session)
    .filter(hasText)
    .map((node) => sample(node, node.styles.fontSize));

export const collectFontFamilySamples = (session: IAuditSession): IValueSample<string>[] =>
  allNodes(session)
    .filter(hasText)
    .map((node) => sample(node, primaryFontFamily(node.styles.fontFamily)))
    .filter((item) => item.value.length > 0);

export const collectSpacingSamples = (session: IAuditSession): IValueSample<number>[] =>
  allNodes(session).flatMap((node) => spacingValuesOf(node).map((value) => sample(node, value)));

export const collectRadiusSamples = (session: IAuditSession): IValueSample<number>[] =>
  allNodes(session)
    .map((node) => sample(node, firstRadiusPx(node.styles.borderRadius)))
    .filter((item) => item.value > 0);
