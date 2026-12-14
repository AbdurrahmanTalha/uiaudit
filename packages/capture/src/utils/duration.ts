import { DURATION_UNIT_MS } from '../constants/index';
import { durationSchema } from '../validators/index';

export const parseDuration = (value: string): number => {
  const trimmed = value.trim();

  if (!durationSchema.safeParse(trimmed).success) {
    throw new Error(`Invalid duration '${value}'. Use a number followed by ms, s, m, h, d or w, like '12h'.`);
  }

  const match = /^(\d+(?:\.\d+)?)\s*(ms|s|m|h|d|w)$/.exec(trimmed)!;

  return Number(match[1]) * DURATION_UNIT_MS[match[2]];
};
