import type { z } from 'zod';
import type { TFlowDef, TProductContext } from './context.types.js';
import type { IIssue, IIssueInput } from './issue.types.js';
import type { ILlmService } from './llm.types.js';
import type { IUINode, TCategory, TSeverity, TSeverityLevel } from './node.types.js';
import type { IAuditSession } from './session.types.js';
import type { IFlowRun, IPageSnapshot, ITextUnit } from './snapshot.types.js';

export type TRuleScope = 'node' | 'text' | 'page' | 'flow' | 'site';
export type TRuleRequirement = 'context' | 'flows' | 'states' | 'llm';
export type TRuleFixable = 'suggestion' | 'html';
export type TVisitorFn<T> = (x: T) => void | Promise<void>;
export type TRuleSetting = TSeverityLevel | [TSeverityLevel, Record<string, unknown>?];

export interface IRuleDocs {
  why: string;
  good?: string;
  bad?: string;
  url?: string;
}

export interface IRuleMeta<O = Record<string, unknown>> {
  id: string;
  category: TCategory | string;
  description: string;
  defaultSeverity: TSeverity;
  scope: TRuleScope;
  options?: z.ZodType<O, z.ZodTypeDef, unknown>;
  uses?: string[];
  requires?: TRuleRequirement[];
  fixable?: TRuleFixable;
  ai?: boolean;
  docs: IRuleDocs;
}

export interface IRuleContext<O = Record<string, unknown>> {
  ruleId: string;
  options: O;
  session: IAuditSession;
  context: TProductContext | null;
  analysis<T>(id: string): T;
  llm?: ILlmService;
  severity: TSeverity;
  report(issue: IIssueInput): void;
  currentPage(): IPageSnapshot | null;
}

export interface IVisitors {
  node?: TVisitorFn<IUINode>;
  text?: TVisitorFn<ITextUnit>;
  page?: TVisitorFn<IPageSnapshot>;
  flow?: TVisitorFn<IFlowRun>;
  siteEnd?: () => void | Promise<void>;
  [selector: string]:
    | TVisitorFn<IUINode>
    | TVisitorFn<ITextUnit>
    | TVisitorFn<IPageSnapshot>
    | TVisitorFn<IFlowRun>
    | (() => void | Promise<void>)
    | undefined;
}

export interface IRuleDefinition<O = Record<string, unknown>> {
  meta: IRuleMeta<O>;
  create(ctx: IRuleContext<O>): IVisitors | Promise<IVisitors>;
}

export interface IAnalyzerContext {
  context: TProductContext | null;
  llm?: ILlmService;
  settings: Record<string, unknown>;
}

export interface IAnalyzerDefinition<T = unknown> {
  id: string;
  dependsOn?: string[];
  version?: number;
  run(session: IAuditSession, deps: Record<string, unknown>, ctx: IAnalyzerContext): T | Promise<T>;
}

export interface IPageLike {
  evaluate<R, A = unknown>(fn: (arg: A) => R | Promise<R>, arg?: A): Promise<R>;
  url(): string;
  [k: string]: unknown;
}

export interface IExtractorDefinition<T = unknown> {
  id: string;
  version?: number;
  inPage?: () => T;
  onPage?: (page: IPageLike, snapshot: Omit<IPageSnapshot, 'ext'>) => Promise<T>;
}

export interface ITarget {
  id: string;
  url: string;
  file?: string;
  do?: string[];
  waitFor?: string;
  profile?: string | null;
  flow?: TFlowDef;
}

export interface ISourceContext {
  cwd: string;
  context: TProductContext | null;
  baseUrl?: string;
}

export interface ISourceDefinition<O = unknown> {
  id: string;
  options?: z.ZodType<O, z.ZodTypeDef, unknown>;
  targets(opts: O, ctx: ISourceContext): Promise<ITarget[]>;
}

export interface ILintSummary {
  errors: number;
  warnings: number;
  infos: number;
  suppressed: number;
  baselined: number;
  staleSuppressions: number;
  pages: number;
  flows: number;
  durationMs: number;
}

export interface ILintResultPage {
  pageId: string;
  url: string;
  viewport: string;
  title: string;
  screenshot: string;
  file?: string;
}

export interface ILintResultRule {
  id: string;
  severity: TSeverity;
  source: string;
}

export interface ILintResult {
  schemaVersion: 1;
  tool: { name: 'uiaudit'; version: string };
  issues: IIssue[];
  pages: ILintResultPage[];
  summary: ILintSummary;
  notices: string[];
  rules: ILintResultRule[];
}

export interface IFormatterContext {
  cwd: string;
  color: boolean;
  outDir?: string;
}

export interface IFormatterDefinition {
  id: string;
  format(result: ILintResult, ctx: IFormatterContext): string | Promise<string>;
}

export interface IPreset {
  rules: Record<string, TRuleSetting>;
}

export interface IPluginDefinition {
  name: string;
  apiVersion: number;
  prefixes: string[];
  rules?: IRuleDefinition<unknown>[];
  analyzers?: IAnalyzerDefinition<unknown>[];
  extractors?: IExtractorDefinition<unknown>[];
  sources?: ISourceDefinition<unknown>[];
  formatters?: IFormatterDefinition[];
  presets?: Record<string, IPreset>;
  llm?: ILlmService;
  categories?: string[];
}
