import type { TStyleKey } from '../types/index.js';

export const FOCUS_INDICATOR_PROPERTIES: TStyleKey[] = ['outline', 'boxShadow', 'borderColor', 'borderWidth', 'background'];

export const HOVER_FEEDBACK_PROPERTIES: TStyleKey[] = [
  'background', 'color', 'borderColor', 'borderWidth', 'boxShadow', 'outline', 'textDecoration', 'opacity',
];

export const COMPONENT_SIGNATURE_PROPERTIES: TStyleKey[] = [
  'background', 'color', 'borderRadius', 'borderWidth', 'borderColor', 'fontSize', 'fontWeight', 'padding',
];

export const NO_STYLE_VALUE = 'none';

export const POINTER_CURSOR = 'pointer';

export const INVISIBLE_STYLE_CHECKS: Partial<Record<TStyleKey, (value: unknown) => boolean>> = {
  outline: (value) => value === NO_STYLE_VALUE || String(value).startsWith('0px'),
  boxShadow: (value) => value === NO_STYLE_VALUE,
  borderWidth: (value) => value === 0,
};
