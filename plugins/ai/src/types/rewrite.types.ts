import type { ITextUnit, TProductContext } from '@uiaudit/core';

export type TFactKind = 'number' | 'date' | 'price' | 'name' | 'glossary';
export type TRewriteRejection = 'locked' | 'missing-fact' | 'word-limit' | 'reading-level' | 'avoided-term' | 'unchanged' | 'empty';

export interface IFact {
  kind: TFactKind;
  value: string;
}

export interface IRewriteInput {
  unit: ITextUnit;
  rewrite: string;
  context: TProductContext | null;
}

export interface IRewriteVerdict {
  accepted: boolean;
  reasons: TRewriteRejection[];
  missingFacts: IFact[];
  readingLevel: number | null;
}
