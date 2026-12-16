import { GENERIC_FONT_FAMILIES, ROOT_FONT_SIZE } from '../constants/index';

export const parseLengthPx = (value: string): number | null => {
  const match = /^(-?[\d.]+)(px|rem|em)?$/.exec(value.trim());

  if (!match) {
    return null;
  }

  const amount = Number(match[1]);

  if (!Number.isFinite(amount)) {
    return null;
  }

  return match[2] === 'rem' || match[2] === 'em' ? amount * ROOT_FONT_SIZE : amount;
};

export const firstRadiusPx = (borderRadius: string): number => {
  const first = borderRadius.trim().split(/\s+/)[0] ?? '';

  if (first.endsWith('%')) {
    return 0;
  }

  return parseLengthPx(first) ?? 0;
};

const unquote = (value: string): string => value.trim().replace(/^["']|["']$/g, '');

export const primaryFontFamily = (fontFamily: string): string => {
  const families = fontFamily.split(',').map(unquote).filter(Boolean);
  const named = families.find((family) => !GENERIC_FONT_FAMILIES.includes(family.toLowerCase()));

  return (named ?? families[0] ?? '').toLowerCase();
};
