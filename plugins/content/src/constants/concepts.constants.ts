import type { TEvidenceKind } from '../types/index';

export const STRONG_EVIDENCE: ReadonlySet<TEvidenceKind> = new Set([
  'defined-inline',
  'abbreviation',
  'same-destination',
  'title-vs-label',
  'glossary',
]);
