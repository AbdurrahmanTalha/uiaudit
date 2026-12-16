export const COLOR_GROUP_DELTA_E = 2.5;
export const COLOR_ALPHA_TOLERANCE = 0.05;
export const SPACING_BASE_CANDIDATES = [8, 4];
export const SPACING_BASE_MIN_SHARE = 0.75;
export const SPACING_BASE_FALLBACK = 4;
export const SYSTEM_VALUE_MIN_SHARE = 0.05;
export const SYSTEM_VALUE_MIN_COUNT = 2;
export const NEAR_VALUE_DISTANCE = 2;
export const CENTERING_MARGIN_MIN = 64;
export const ROOT_FONT_SIZE = 16;
export const SPACING_NAME_PATTERN = /space|spacing|gap|gutter|inset|stack/i;
export const RADIUS_NAME_PATTERN = /radius|rounded|corner/i;
export const FONT_SIZE_NAME_PATTERN = /font-?size|text-|fs-|type-?scale|typography/i;
export const FONT_FAMILY_NAME_PATTERN = /font-?family|font-(sans|serif|mono|body|heading)/i;
export const DTCG_VALUE_KEY = '$value';
export const DTCG_TYPE_KEY = '$type';
export const GENERIC_FONT_FAMILIES = [
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  'ui-sans-serif',
  'ui-serif',
  'ui-monospace',
];
export const DTCG_ALIAS_PATTERN = /^\{([^}]+)\}$/;
export const DTCG_ALIAS_MAX_DEPTH = 10;
