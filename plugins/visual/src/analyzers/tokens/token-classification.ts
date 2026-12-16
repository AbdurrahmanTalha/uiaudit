import {
  FONT_FAMILY_NAME_PATTERN,
  FONT_SIZE_NAME_PATTERN,
  RADIUS_NAME_PATTERN,
  SPACING_NAME_PATTERN,
} from '../../constants/index';
import type { INamedToken, TTokenKind } from '../../types/index';
import { colorKey, looksLikeColor, parseColor, parseLengthPx } from '../../utils/index';

const dimensionKindFromName = (name: string): TTokenKind | null => {
  if (RADIUS_NAME_PATTERN.test(name)) {
    return 'radius';
  }

  if (FONT_SIZE_NAME_PATTERN.test(name)) {
    return 'fontSize';
  }

  if (SPACING_NAME_PATTERN.test(name)) {
    return 'spacing';
  }

  return null;
};

const colorToken = (name: string, value: string): INamedToken | null => {
  const parsed = parseColor(value);

  return parsed ? { name, kind: 'color', value: colorKey(parsed) } : null;
};

const dimensionToken = (name: string, value: string, kind: TTokenKind | null): INamedToken | null => {
  const pixels = parseLengthPx(value);

  if (pixels === null || kind === null) {
    return null;
  }

  return { name, kind, value: pixels };
};

export const classifyNamedValue = (
  name: string,
  value: string,
  declaredKind?: TTokenKind | null,
): INamedToken | null => {
  if (declaredKind === 'color' || (declaredKind === undefined && looksLikeColor(value))) {
    return colorToken(name, value);
  }

  if (declaredKind === 'fontFamily' || (declaredKind === undefined && FONT_FAMILY_NAME_PATTERN.test(name))) {
    return { name, kind: 'fontFamily', value: value.trim() };
  }

  return dimensionToken(name, value, declaredKind ?? dimensionKindFromName(name));
};

export const kindFromNameOnly = dimensionKindFromName;
