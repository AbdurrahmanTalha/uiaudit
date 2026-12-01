import type { TGlossaryEntry } from '@uiaudit/core';
import type { ITermOccurrence, ITextPosition } from './terms.types.js';

export type TVariantStatus = 'canonical' | 'short' | 'abbreviation' | 'variant';

export type TOccurrenceProblem =
  | 'in-navigation'
  | 'in-title'
  | 'before-full-term'
  | 'undefined-abbreviation'
  | 'abbreviation-never'
  | 'variant';

export interface IVariantPolicy {
  norm: string;
  status: TVariantStatus;
  abbreviationPolicy?: TGlossaryEntry['abbreviationPolicy'];
}

export interface IOccurrenceVerdict {
  occurrence: ITermOccurrence;
  problem: TOccurrenceProblem | null;
}

export interface IVariantBreakdown {
  text: string;
  norm: string;
  status: TVariantStatus;
  count: number;
  pages: string[];
  allowed: number;
  flagged: number;
  problems: Partial<Record<TOccurrenceProblem, number>>;
}

export interface IConceptPolicyInput {
  canonical: string;
  canonicalText: string;
  glossary: TGlossaryEntry | undefined;
}

export interface IPagePositions {
  fullTerm: Map<string, ITextPosition[]>;
  definitions: Map<string, ITextPosition[]>;
}

export interface IConceptJudgement {
  verdicts: IOccurrenceVerdict[];
  policies: Map<string, IVariantPolicy>;
}
