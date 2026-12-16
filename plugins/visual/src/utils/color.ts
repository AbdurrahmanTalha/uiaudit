import { converter, differenceCiede2000, formatHex, parse } from 'culori';
import type { IParsedColor } from '../types/index';

const toOklch = converter('oklch');
const ciede2000 = differenceCiede2000();

const roundAlpha = (alpha: number | undefined): number => Math.round((alpha ?? 1) * 100) / 100;

export const parseColor = (value: string): IParsedColor | null => {
  const color = parse(value.trim());

  if (!color) {
    return null;
  }

  return { hex: formatHex(color), alpha: roundAlpha(color.alpha) };
};

export const isVisibleColor = (value: string): boolean => {
  const parsed = parseColor(value);

  return parsed !== null && parsed.alpha > 0;
};

export const colorKey = (color: IParsedColor): string => (color.alpha >= 1 ? color.hex : `${color.hex}@${color.alpha}`);

export const parseColorKey = (key: string): IParsedColor => {
  const [hex, alpha] = key.split('@');

  return { hex: hex ?? key, alpha: alpha === undefined ? 1 : Number(alpha) };
};

export const describeColorKey = (key: string): string => {
  const { hex, alpha } = parseColorKey(key);

  return alpha >= 1 ? hex : `${hex} at ${Math.round(alpha * 100)}% opacity`;
};

export const deltaE = (first: string, second: string): number => ciede2000(first, second);

export const chromaOf = (hex: string): number => toOklch(hex)?.c ?? 0;

export const lightnessOf = (hex: string): number => toOklch(hex)?.l ?? 1;

export const looksLikeColor = (value: string): boolean =>
  !/^-?[\d.]+(px|rem|em|%)?$/.test(value.trim()) && parse(value.trim()) !== undefined;
