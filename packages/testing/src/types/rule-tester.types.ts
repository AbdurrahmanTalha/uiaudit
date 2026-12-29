import type {
  flowDefSchema,
  IIssue,
  IPluginDefinition,
  IRuleDefinition,
  TPageDefInput,
  TProductContextInput,
  TSeverity,
  TViewportSpec,
} from '@uiaudit/core';
import type { z } from 'zod';
import type { TFixturePages } from './fixture.types';

export type TFlowDefInput = z.input<typeof flowDefSchema>;
export type TRuleOptions = Record<string, unknown>;

export interface IRuleTesterOptions {
  viewports?: TViewportSpec[];
  css?: string;
  plugins?: IPluginDefinition[];
  context?: TProductContextInput;
  pageDefs?: TPageDefInput[];
  states?: boolean;
  a11y?: boolean;
}

export interface IRuleTesterCase<O = TRuleOptions> {
  name?: string;
  html?: string;
  pages?: TFixturePages;
  css?: string;
  context?: TProductContextInput;
  pageDefs?: TPageDefInput[];
  flows?: TFlowDefInput[];
  options?: O;
  viewports?: TViewportSpec[];
}

export interface IExpectedIssue {
  messageIncludes?: string;
  nodeCount?: number;
  severity?: TSeverity;
  ruleId?: string;
  pageId?: string;
  flow?: string;
}

export interface IRuleTesterInvalidCase<O = TRuleOptions> extends IRuleTesterCase<O> {
  issues: IExpectedIssue[];
}

export interface IRuleTesterCases<O = TRuleOptions> {
  valid: IRuleTesterCase<O>[];
  invalid: IRuleTesterInvalidCase<O>[];
}

export interface ICaseRunInput<O = TRuleOptions> {
  rule: IRuleDefinition<O>;
  testCase: IRuleTesterCase<O>;
  tester: IRuleTesterOptions;
}

export interface IIssueMismatch {
  index: number;
  field: keyof IExpectedIssue;
  expected: unknown;
  actual: unknown;
  issue: IIssue;
}

export type TIssueFieldReader = (issue: IIssue) => unknown;
export type TIssueFieldMatcher = (expected: unknown, actual: unknown) => boolean;

export interface IRuleTester {
  run<O>(rule: IRuleDefinition<O>, cases: IRuleTesterCases<O>): void;
}
