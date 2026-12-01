import { defineRule } from '@uiaudit/core';
import type { IIssueInput, IPageSnapshot, IRuleContext, ITextUnit } from '@uiaudit/core';
import { AI_CATEGORY_CONTENT, CONTENT_REVIEW_PROMPT, CONTENT_REVIEW_RULE_ID } from '../constants/index.js';
import { checkRewrite } from '../rewrite/index.js';
import type { TContentReview, TContentReviewOptions, TPageIssue, TUnitIssue, TUnitReview } from '../types/index.js';
import { contentReviewOptionsSchema, contentReviewSchema } from '../validators/index.js';
import { confidenceOf, onceEach, ruleLlm, sortedJoin } from './rule-llm.js';

const unitKey = (unitId: string, issue: TUnitIssue): string => `unit:${unitId}:${issue.criterion}`;
const pageKey = (issue: TPageIssue): string => `page:${sortedJoin(issue.relatedUnitIds)}`;

export const contentReviewKeys = (value: unknown): string[] => {
  const review = value as TContentReview;
  return [
    ...review.units.flatMap((unit) => unit.issues.map((issue) => unitKey(unit.unitId, issue))),
    ...review.pageIssues.map(pageKey),
  ];
};

type TReporter = (input: IIssueInput) => void;

interface IUnitReportEnv {
  ctx: IRuleContext<TContentReviewOptions>;
  page: IPageSnapshot;
  agreement: Record<string, number>;
}

const rewriteFields = (env: IUnitReportEnv, unit: ITextUnit, review: TUnitReview): Partial<IIssueInput> => {
  if (!review.rewrite || !env.ctx.options.rewrites) return {};
  const verdict = checkRewrite({ unit, rewrite: review.rewrite, context: env.ctx.context });
  if (verdict.accepted) return { rewrite: { before: unit.text, after: review.rewrite } };
  return { data: { rewriteRejected: verdict.reasons, missingFacts: verdict.missingFacts.map((fact) => fact.value) } };
};

const reportUnit = (env: IUnitReportEnv, review: TUnitReview, report: TReporter): void => {
  const unit = env.ctx.session.text(review.unitId);
  if (!unit) return;
  review.issues.forEach((issue, index) => {
    const key = unitKey(review.unitId, issue);
    const extra = index === 0 ? rewriteFields(env, unit, review) : {};
    report({
      message: `${issue.criterion}: ${issue.problem}`,
      why: issue.why,
      textIds: [unit.id],
      nodeIds: [unit.nodeId],
      pageIds: [env.page.pageId],
      confidence: confidenceOf(env.agreement, key),
      key,
      ...extra,
      data: { criterion: issue.criterion, scores: review.scores, original: unit.text, ...(extra.data ?? {}) },
    });
  });
};

const reportPageIssue = (env: IUnitReportEnv, issue: TPageIssue, report: TReporter): void => {
  const key = pageKey(issue);
  report({
    message: issue.problem,
    why: issue.why,
    textIds: issue.relatedUnitIds,
    pageIds: [env.page.pageId],
    confidence: confidenceOf(env.agreement, key),
    key,
  });
};

export const contentReview = defineRule<TContentReviewOptions>({
  meta: {
    id: CONTENT_REVIEW_RULE_ID,
    category: AI_CATEGORY_CONTENT,
    description: 'LLM review of every text unit for usefulness, clarity, labelling, concision and consistency, with guarded rewrites.',
    defaultSeverity: 'warning',
    scope: 'page',
    options: contentReviewOptionsSchema,
    requires: ['llm'],
    fixable: 'suggestion',
    ai: true,
    docs: {
      why: 'Text that reads fine alone can still fail the audience or the page purpose. A page-level review sees each unit in context.',
      bad: 'A button labelled "Submit" on a booking page for older patients.',
      good: 'A button labelled "Book appointment".',
    },
  },
  create(ctx) {
    const firstTime = onceEach();
    return {
      async page(page) {
        const llm = ruleLlm(ctx);
        if (!llm || !firstTime(page.pageId) || page.text.length === 0) return;
        const result = await llm.structured(contentReviewSchema, {
          prompt: CONTENT_REVIEW_PROMPT,
          pages: [page.pageId],
          agreementKeys: contentReviewKeys,
        });
        const env: IUnitReportEnv = { ctx, page, agreement: result.agreement };
        const report = (input: IIssueInput) => ctx.report(input);
        for (const unit of result.value.units) reportUnit(env, unit, report);
        for (const issue of result.value.pageIssues) reportPageIssue(env, issue, report);
      },
    };
  },
});
