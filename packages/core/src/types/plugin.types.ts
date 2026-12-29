import type { z } from 'zod';
import type { TProductContext } from './context.types';
import type { IIssue, IIssueInput } from './issue.types';
import type { IUINode, TCategory, TSeverity, TSeverityLevel } from './node.types';
import type { IAuditSession } from './session.types';
import type { IFlowRun, IPageSnapshot, ITextUnit } from './snapshot.types';
import type { TFlowDef, TPageDef } from './source.types';

export type TRuleScope = 'node' | 'text' | 'page' | 'flow' | 'site';
export type TRuleRequirement = 'context' | 'flows' | 'states';
export type TRuleFixable = 'suggestion';
export type TVisitorFn<T> = (x: T) => void | Promise<void>;
export type TRuleSetting = TSeverityLevel | [TSeverityLevel, Record<string, unknown>?];

export interface IRuleDocs {
  why: string;
  good?: string;
  bad?: string;
  details?: string;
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
  docs: IRuleDocs;
}

export interface IRuleContext<O = Record<string, unknown>> {
  ruleId: string;
  options: O;
  session: IAuditSession;
  context: TProductContext | null;
  analysis<T>(id: string): T;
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
  [nodeSelector: `node[${string}`]: TVisitorFn<IUINode> | undefined;
  [textSelector: `text[${string}`]: TVisitorFn<ITextUnit> | undefined;
  [pageSelector: `page[${string}`]: TVisitorFn<IPageSnapshot> | undefined;
  [flowSelector: `flow[${string}`]: TVisitorFn<IFlowRun> | undefined;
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
  settings: Record<string, unknown>;
}

export interface IAnalyzerDefinition<T = unknown> {
  id: string;
  dependsOn?: string[];
  cache?: boolean;
  version?: number;
  run(session: IAuditSession, deps: Record<string, unknown>, ctx: IAnalyzerContext): T | Promise<T>;
}

export interface IPageLike {
  evaluate<R, A = unknown>(fn: (arg: A) => R | Promise<R>, arg?: A): Promise<R>;
  url(): string;
  // biome-ignore lint/suspicious/noExplicitAny: a Playwright Page is only assignable when the index signature is any
  [k: string]: any;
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
  pages?: TPageDef[];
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
  docsUrl?: string;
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
  categories?: string[];
}
