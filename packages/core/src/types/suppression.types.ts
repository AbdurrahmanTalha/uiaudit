import type { ISuppressionMark } from './node.types.js';
import type { IIgnoreConfig } from './config.types.js';
import type { ICoreRuleIssuer } from './runtime.types.js';
import type { IAuditSession } from './session.types.js';
import type { IIssue } from './issue.types.js';
import type { IPageSnapshot, ISuppressionDirective } from './snapshot.types.js';

export interface IDirectiveRecord {
  page: IPageSnapshot;
  directive: ISuppressionDirective;
  matchedRules: Set<string>;
}

export interface ISuppressionOutcome {
  kept: IIssue[];
  suppressed: number;
  unused: IIssue[];
}

export interface IBaselineOutcome {
  kept: IIssue[];
  baselined: number;
}

export interface ISuppressionInput {
  issues: IIssue[];
  pages: IPageSnapshot[];
  ignore: IIgnoreConfig[];
  coreRules: ICoreRuleIssuer;
  isRuleActiveOn: (ruleId: string, page: IPageSnapshot) => boolean;
  session: IAuditSession;
}

export interface IInlineSuppressionMatch {
  page: IPageSnapshot;
  marks: ISuppressionMark[];
}
