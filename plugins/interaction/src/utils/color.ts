import { MAX_RGB_DISTANCE, RGB_FUNCTION_PATTERN, WHITE } from '../constants/index';
import type { IRgba } from '../types/index';

const parseAlpha = (raw: string | undefined): number => {
  if (raw === undefined) {
    return 1;
  }

  return raw.endsWith('%') ? Number.parseFloat(raw) / 100 : Number.parseFloat(raw);
};

export const parseColor = (value: string): IRgba | null => {
  const match = RGB_FUNCTION_PATTERN.exec(value.trim());

  if (!match) {
    return null;
  }

  return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]), a: parseAlpha(match[4]) };
};

export const isOpaqueEnough = (color: IRgba | null): color is IRgba => color !== null && color.a > 0;

export const compositeOver = (top: IRgba, bottom: IRgba): IRgba => ({
  r: top.r * top.a + bottom.r * (1 - top.a),
  g: top.g * top.a + bottom.g * (1 - top.a),
  b: top.b * top.a + bottom.b * (1 - top.a),
  a: 1,
});

export const colorDistance = (first: IRgba, second: IRgba): number =>
  Math.hypot(first.r - second.r, first.g - second.g, first.b - second.b) / MAX_RGB_DISTANCE;

export const solidColorOr = (value: string, fallback: IRgba = WHITE): IRgba => {
  const parsed = parseColor(value);

  return isOpaqueEnough(parsed) ? compositeOver(parsed, fallback) : fallback;
};
