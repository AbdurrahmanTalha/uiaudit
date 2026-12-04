import type { TTextCase } from '../types/index.js';

export const TEXT_CASE_PATTERNS: readonly [TTextCase, RegExp][] = [
  ['sentence', /sentence[\s-]case/i],
  ['title', /title[\s-]case/i],
  ['upper', /(upper[\s-]?case|all[\s-]caps)/i],
];
