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
