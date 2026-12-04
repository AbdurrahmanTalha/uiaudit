import { defineRule } from '@uiaudit/core';
import { AI_CATEGORY_CONCEPTUAL, CONCEPT_REVIEW_PROMPT, CONCEPT_REVIEW_RULE_ID, USER_STORIES_MESSAGE } from '../constants/index.js';
import type { TConceptFinding, TConceptReview, TConceptReviewOptions } from '../types/index.js';
import { conceptReviewOptionsSchema, conceptReviewSchema } from '../validators/index.js';
import { confidenceOf, onceEach, ruleLlm } from './rule-llm.js';

const conceptKey = (finding: TConceptFinding): string => `concept:${finding.nodeId}:${finding.kind}`;

export const conceptReviewKeys = (value: unknown): string[] => (value as TConceptReview).concepts.map(conceptKey);

export const conceptReview = defineRule<TConceptReviewOptions>({
  meta: {
    id: CONCEPT_REVIEW_RULE_ID,
    category: AI_CATEGORY_CONCEPTUAL,
    description: 'Icon meaning and terminology checked against domain conventions, with user stories inferred from the page.',
    defaultSeverity: 'warning',
    scope: 'page',
    options: conceptReviewOptionsSchema,
    requires: ['llm'],
    ai: true,
    docs: {
      why: 'An icon or term that means something else in the product domain makes users guess, or act on the wrong idea.',
      bad: 'A floppy-disk icon used to download a report.',
      good: 'A download-arrow icon used to download a report.',
    },
  },
  create(ctx) {
    const firstTime = onceEach();
    return {
      async page(page) {
        const llm = ruleLlm(ctx);
        if (!llm || !firstTime(page.pageId)) return;
        const result = await llm.structured(conceptReviewSchema, {
          prompt: CONCEPT_REVIEW_PROMPT,
          pages: [page.pageId],
          agreementKeys: conceptReviewKeys,
        });
        for (const finding of result.value.concepts) {
          const key = conceptKey(finding);
          ctx.report({
            message: `${finding.kind === 'icon' ? 'Icon' : 'Term'} "${finding.observed}": ${finding.problem}`,
            why: finding.why,
            nodeIds: [finding.nodeId],
            pageIds: [page.pageId],
            confidence: confidenceOf(result.agreement, key),
            key,
            data: { kind: finding.kind, observed: finding.observed, expectedMeaning: finding.expectedMeaning },
          });
        }
        if (ctx.options.userStories && result.value.userStories.length > 0) {
          ctx.report({
            message: `${USER_STORIES_MESSAGE}: ${result.value.userStories.length}`,
            severity: 'info',
            pageIds: [page.pageId],
            key: 'user-stories',
            data: { userStories: result.value.userStories },
          });
        }
      },
    };
  },
});
