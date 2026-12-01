import type { TTextRole } from '@uiaudit/core';

export type TTermKind = 'phrase' | 'abbreviation';

export interface IExtractedTerm {
  text: string;
  offset: number;
  kind: TTermKind;
}

export interface ITermOccurrence {
  text: string;
  norm: string;
  kind: TTermKind;
  unitId: string;
  nodeId: string;
  pageId: string;
  role: TTextRole;
  order: number;
  offset: number;
  locked: boolean;
}

export interface IAbbreviationDefinition {
  abbreviation: string;
  abbreviationNorm: string;
  phrase: string;
  phraseNorm: string;
  pageId: string;
  unitId: string;
  order: number;
  offset: number;
}

export interface IFoundDefinition {
  abbreviation: string;
  phrase: string;
  offset: number;
}

export interface ITextPosition {
  order: number;
  offset: number;
}

export interface ICompromiseTerm {
  text: string;
  pre: string;
  post: string;
  tags: string[];
  offset: { start: number; length: number };
}

export interface ICompromiseMatch {
  terms: ICompromiseTerm[];
}
