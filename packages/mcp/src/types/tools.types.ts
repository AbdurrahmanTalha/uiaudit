import type { z } from 'zod';
import type { ILintTargetsOptions, ILintTargetsResult } from '@uiaudit/cli';
import type { IFix, IIssue, ILintSummary, IRewrite } from '@uiaudit/core';
import type { explainRuleInputSchema, lintToolInputSchema, listRulesInputSchema } from '../validators/tools.validators.js';

export type TLintToolInput = z.infer<typeof lintToolInputSchema>;
export type TExplainRuleInput = z.infer<typeof explainRuleInputSchema>;
export type TListRulesInput = z.infer<typeof listRulesInputSchema>;
export type TLintRunner = (options: ILintTargetsOptions) => Promise<ILintTargetsResult>;

export interface IMcpServerOptions {
  cwd: string;
  configPath?: string;
  runLint?: TLintRunner;
}

export interface IToolTextContent {
  type: 'text';
  text: string;
}

export interface IToolResult {
  [key: string]: unknown;
  content: IToolTextContent[];
  isError?: boolean;
}

export interface IMcpIssue {
  ruleId: string;
  severity: IIssue['severity'];
  message: string;
  why: string;
  pageId: string | null;
  url: string | null;
  viewport: string | null;
  file?: string;
  selectors: string[];
  pages: string[];
  flow?: string;
  fix?: IFix;
  rewrite?: IRewrite;
  fingerprint: string;
}

export interface IMcpLintOutput {
  exitCode: number;
  summary: ILintSummary;
  issues: IMcpIssue[];
  notices: string[];
}
