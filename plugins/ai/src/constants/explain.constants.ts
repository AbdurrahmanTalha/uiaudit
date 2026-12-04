import type { TImpactLevel } from '../types/index.js';

export const DEFAULT_EXPLAIN_BATCH_SIZE = 20;
export const IMPACT_ORDER: Record<TImpactLevel, number> = { high: 0, medium: 1, low: 2 };
export const SEVERITY_ORDER: Record<string, number> = { error: 0, warning: 1, info: 2 };
export const EXPLAIN_PROMPT = [
  'Explain each issue below in plain language for a product team, in one or two sentences.',
  'Rate its impact on users of this product as low, medium or high.',
  'Return one item per issue, using the issue index given.',
].join('\n');
