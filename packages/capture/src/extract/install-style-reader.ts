import type { INodeStyles } from '@uiaudit/core';
import type { IUiauditWindow } from '../types/index.js';

export function installStyleReader(): void {
  const toPixels = (value: string): number => {
    const parsed = parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const lineHeightOf = (style: CSSStyleDeclaration): number =>
    style.lineHeight === 'normal'
      ? Math.round(toPixels(style.fontSize) * 1.2 * 100) / 100
      : toPixels(style.lineHeight);

  const sidesOf = (style: CSSStyleDeclaration, property: string): [number, number, number, number] => [
    toPixels(style.getPropertyValue(`${property}-top`)),
    toPixels(style.getPropertyValue(`${property}-right`)),
    toPixels(style.getPropertyValue(`${property}-bottom`)),
    toPixels(style.getPropertyValue(`${property}-left`)),
  ];

  const outlineOf = (style: CSSStyleDeclaration): string =>
    style.outlineStyle === 'none' ? 'none' : `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`;

  const readStyles = (element: Element): INodeStyles => {
    const style = getComputedStyle(element);
    return {
      color: style.color,
      background: style.backgroundColor,
      borderColor: style.borderTopColor,
      borderRadius: style.borderRadius,
      borderWidth: toPixels(style.borderTopWidth),
      fontFamily: style.fontFamily,
      fontSize: toPixels(style.fontSize),
      fontWeight: Number(style.fontWeight) || 400,
      lineHeight: lineHeightOf(style),
      padding: sidesOf(style, 'padding'),
      margin: sidesOf(style, 'margin'),
      gap: Math.max(toPixels(style.rowGap), toPixels(style.columnGap)),
      boxShadow: style.boxShadow,
      outline: outlineOf(style),
      textDecoration: style.textDecorationLine,
      opacity: Number(style.opacity),
      cursor: style.cursor,
      display: style.display,
      position: style.position,
    };
  };

  (window as unknown as IUiauditWindow).__uiaudit = { readStyles };
}
