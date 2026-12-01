import type { IResolvedRuleSet } from './resolve.types.js';
import type { ILintOptions } from './engine.types.js';
import type { TProductContext } from './context.types.js';
import type { IAnalyzerOutcome } from './analyzer.types.js';
import type { ILlmService } from './llm.types.js';
import type { IIssueInput } from './issue.types.js';
import type { IAuditSession } from './session.types.js';
import type { TIssueSource } from './issue.types.js';
import type { IIssue } from './issue.types.js';
import type { IFlowRun, IPageSnapshot } from './snapshot.types.js';
import type { TSeverity } from './node.types.js';
import type { IPluginDefinition, IRuleDefinition, TVisitorFn } from './plugin.types.js';
import type { IResolvedRule } from './resolve.types.js';

export type TVisitorTarget = 'node' | 'text' | 'page' | 'flow';

export interface ISelectorFilter {
  key: string;
  values: string[] | null;
}

export interface IParsedSelectorKey {
  target: TVisitorTarget;
  filters: ISelectorFilter[];
}

export interface IVisitorEntry {
  target: TVisitorTarget;
  filters: ISelectorFilter[];
  fn: TVisitorFn<any>;
}

export interface IRuleInstance {
  ruleId: string;
  rule: IRuleDefinition<any>;
  plugin: IPluginDefinition;
  resolved: IResolvedRule;
  variantIndex: number;
  severity: TSeverity;
  options: unknown;
}

export interface IRequirementEnv {
  context: boolean;
  flows: boolean;
  states: boolean;
  llm: boolean;
  analyzers: ReadonlySet<string>;
}

export interface IRunnableRules {
  rules: IResolvedRule[];
  notices: string[];
}

export interface IRuleRunner {
  instance: IRuleInstance;
  entries: IVisitorEntry[];
  siteEnd?: () => void | Promise<void>;
  failed: boolean;
  currentPage: IPageSnapshot | null;
  currentFlow: IFlowRun | null;
}

export interface IIssueSink {
  add(issue: IIssue): void;
  issues(): IIssue[];
}

export interface ICompiledVisitors {
  entries: IVisitorEntry[];
  siteEnd?: () => void | Promise<void>;
}

export interface IIssueBuildEnv {
  session: IAuditSession;
  page: IPageSnapshot | null;
  flow: IFlowRun | null;
}

export interface IIssueIdentity {
  ruleId: string;
  category: string;
  severity: TSeverity;
  why: string;
  source: TIssueSource;
}

export interface IFingerprintInput {
  ruleId: string;
  pages: string[];
  nodePaths: string[];
  texts: string[];
  key?: string;
  message: string;
}

export interface ITraversalEnv {
  session: IAuditSession;
  analyses: IAnalyzerOutcome;
  llm?: ILlmService;
  sink: IIssueSink;
  coreRules: ICoreRuleIssuer;
}

export interface ICoreRuleIssuer {
  issue(ruleId: string, input: IIssueInput, env: IIssueBuildEnv): IIssue | null;
}

export interface ISnapshotRequest {
  options: ILintOptions;
  plugins: IPluginDefinition[];
  context: TProductContext | null;
  enabledRules: IResolvedRule[];
}

export interface IResultInput {
  issues: IIssue[];
  session: IAuditSession;
  instances: IRuleInstance[];
  notices: string[];
  suppressed: number;
  baselined: number;
  startedAt: number;
  version: string;
}

export interface IPreparedRun {
  plugins: IPluginDefinition[];
  context: TProductContext | null;
  ruleSet: IResolvedRuleSet;
  notices: string[];
  startedAt: number;
  version: string;
}

export interface IRuleExecution {
  session: IAuditSession;
  instances: IRuleInstance[];
  issues: IIssue[];
  coreRules: ICoreRuleIssuer;
  notices: string[];
}
