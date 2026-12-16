import type { TStyleProperty } from '../types/index';

export const CLUSTER_ROLES = ['button', 'textbox', 'searchbox', 'combobox', 'spinbutton', 'tab', 'menuitem'];
export const SEPARATELY_CLUSTERED_TAGS = ['textarea', 'select'];
export const COMPONENT_ATTRIBUTE = 'data-component';
export const STYLE_PROPERTIES: TStyleProperty[] = [
  'height',
  'radius',
  'padding',
  'fontSize',
  'fontWeight',
  'borderWidth',
];
export const STYLE_PROPERTY_LABELS: Record<TStyleProperty, string> = {
  height: 'height',
  radius: 'radius',
  padding: 'padding',
  fontSize: 'font size',
  fontWeight: 'weight',
  borderWidth: 'border',
};
export const PRIMARY_MIN_CHROMA = 0.08;
export const PRIMARY_DARK_MAX_LIGHTNESS = 0.3;
export const PRIMARY_MIN_ALPHA = 0.5;
export const PRIMARY_AREA_RATIO = 0.75;
