import type { IIssue, ILintResultPage, TSeverity } from '@uiaudit/core';

export type TGroupKind = 'page' | 'site';

export interface IIssueGroup {
  kind: TGroupKind;
  label: string;
  page: ILintResultPage | null;
  issues: IIssue[];
}

export interface IImageSize {
  width: number;
  height: number;
}

export interface IEmbeddedImage {
  dataUri: string;
  size: IImageSize | null;
}

export type TSeverityCounts = Record<TSeverity, number>;
