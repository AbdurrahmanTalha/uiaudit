import type { IBox, INodeStyles, TSuppressionKind, TTextRole } from '@uiaudit/core';

export type TStyleKey = keyof INodeStyles;

export interface IInPageInput {
  skippedTags: string[];
  attributeWhitelist: string[];
  interactiveRoles: string[];
  implicitRoles: Record<string, string>;
  maxTextLength: number;
  lockedSelectors: string[];
  lockedPatterns: string[];
}

export interface IRawNode {
  index: number;
  parentIndex: number | null;
  selector: string;
  path: string;
  tag: string;
  role: string | null;
  text: string;
  attrs: Record<string, string>;
  box: IBox;
  styles: INodeStyles;
  interactive: boolean;
  directiveIndexes: number[];
}

export interface IRawTextUnit {
  nodeIndex: number;
  role: TTextRole;
  text: string;
  section?: string;
  destination?: string;
  locked: boolean;
}

export interface IRawDirective {
  kind: TSuppressionKind;
  rules: string[];
  reason?: string;
  nodeIndex: number | null;
  selector: string;
  path: string;
}

export interface IInPageResult {
  title: string;
  nodes: IRawNode[];
  text: IRawTextUnit[];
  directives: IRawDirective[];
}

export interface IInPageHelpers {
  readStyles(element: Element): INodeStyles;
}

export interface IUiauditWindow extends Window {
  __uiaudit?: IInPageHelpers;
}

export interface IDescribeElementOptions {
  buttonInputTypes: string[];
  editableSelector: string;
}
