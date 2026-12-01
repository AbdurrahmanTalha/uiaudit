import type { TEvidenceKind } from '../types/index.js';

export const STRONG_EVIDENCE: ReadonlySet<TEvidenceKind> = new Set([
  'defined-inline', 'abbreviation', 'same-destination', 'title-vs-label', 'glossary',
]);

export const CONFIRMATION_RUNS = 3;

export const CONFIRMATION_AGREEMENT = 2 / 3;

export const CONFIRMATION_EXCERPT_LIMIT = 6;

export const SAME_CONCEPT_KEY = 'same';

export const DIFFERENT_CONCEPT_KEY = 'different';
