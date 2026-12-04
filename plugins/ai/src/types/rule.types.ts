import type { IIssueInput, IPageSnapshot, IRuleContext } from '@uiaudit/core';
import type { TContentReviewOptions } from './review.types.js';

export type TIssueReporter = (input: IIssueInput) => void;

export interface IUnitReportEnv {
  ctx: IRuleContext<TContentReviewOptions>;
  page: IPageSnapshot;
  agreement: Record<string, number>;
}
