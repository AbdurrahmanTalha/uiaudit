import type { IBox, TCategory, TSeverity } from './node.types';

export type TFixKind = 'suggestion' | 'html';
export type TFixPatchOp = 'set-attr' | 'remove-attr' | 'set-style' | 'set-text' | 'replace-outer';

export interface IFixPatch {
  selector: string;
  op: TFixPatchOp;
  name?: string;
  value?: string;
}

export interface IFix {
  kind: TFixKind;
  text: string;
  patch?: IFixPatch;
}

export interface IRewrite {
  before: string;
  after: string;
}

export interface IIssueInput {
  message: string;
  nodeIds?: string[];
  textIds?: string[];
  pageIds?: string[];
  flow?: string;
  fix?: IFix;
  rewrite?: IRewrite;
  why?: string;
  severity?: TSeverity;
  data?: Record<string, unknown>;
  key?: string;
}

export interface IIssueElement {
  tag: string;
  id?: string;
  classes: string[];
  text: string;
}

export interface IIssueLocation {
  pageId: string | null;
  url: string | null;
  viewport: string | null;
  pages: string[];
  nodeIds: string[];
  textIds: string[];
  selectors: string[];
  boxes: IBox[];
  elements?: IIssueElement[];
  file?: string;
}

export interface IIssue {
  ruleId: string;
  category: TCategory | string;
  severity: TSeverity;
  message: string;
  why: string;
  location: IIssueLocation;
  fix?: IFix;
  rewrite?: IRewrite;
  flow?: string;
  fingerprint: string;
  data?: Record<string, unknown>;
}
