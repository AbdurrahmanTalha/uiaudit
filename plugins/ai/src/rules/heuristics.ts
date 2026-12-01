import { defineRule } from '@uiaudit/core';
import {
  AI_CATEGORY_COMMUNICATIONAL,
  HEURISTIC_SEVERITY_MAP,
  HEURISTICS_EXAMPLES_INTRO,
  HEURISTICS_PROMPT_INTRO,
  HEURISTICS_RULE_ID,
  UICRIT_EXAMPLES,
} from '../constants/index.js';
import type { THeuristicFinding, THeuristicsOptions, THeuristicsReview } from '../types/index.js';
import { heuristicsOptionsSchema, heuristicsReviewSchema } from '../validators/index.js';
import { confidenceOf, onceEach, ruleLlm } from './rule-llm.js';

const findingAnchor = (finding: THeuristicFinding): string => finding.nodeIds[0] ?? finding.textIds[0] ?? 'page';

const findingKey = (finding: THeuristicFinding): string => `heuristic:${finding.heuristic.toLowerCase()}:${findingAnchor(finding)}`;

export const heuristicsKeys = (value: unknown): string[] => (value as THeuristicsReview).findings.map(findingKey);

const numbered = (items: readonly string[]): string[] => items.map((item, index) => `${index + 1}. ${item}`);

export const heuristicsPrompt = (options: THeuristicsOptions): string =>
  [
    HEURISTICS_PROMPT_INTRO,
    ...numbered(options.heuristics),
    HEURISTICS_EXAMPLES_INTRO,
    ...(options.examples ?? UICRIT_EXAMPLES).map((example) => `- ${example}`),
  ].join('\n');

export const heuristics = defineRule<THeuristicsOptions>({
  meta: {
    id: HEURISTICS_RULE_ID,
    category: AI_CATEGORY_COMMUNICATIONAL,
    description: "Critique of each page against chosen usability heuristics, Nielsen's ten by default.",
    defaultSeverity: 'warning',
    scope: 'page',
    options: heuristicsOptionsSchema,
    requires: ['llm'],
    ai: true,
    docs: {
      why: 'Heuristic review finds broad usability problems that no single deterministic rule covers.',
      url: 'https://www.nngroup.com/articles/ten-usability-heuristics/',
    },
  },
  create(ctx) {
    const firstTime = onceEach();
    return {
      async page(page) {
        const llm = ruleLlm(ctx);
        if (!llm || !firstTime(page.pageId)) return;
        const result = await llm.structured(heuristicsReviewSchema, {
          prompt: heuristicsPrompt(ctx.options),
          pages: [page.pageId],
          agreementKeys: heuristicsKeys,
        });
        for (const finding of result.value.findings) {
          const key = findingKey(finding);
          ctx.report({
            message: `${finding.heuristic}: ${finding.problem}`,
            why: finding.why,
            severity: HEURISTIC_SEVERITY_MAP[finding.severity],
            nodeIds: finding.nodeIds,
            textIds: finding.textIds,
            pageIds: [page.pageId],
            confidence: confidenceOf(result.agreement, key),
            key,
            data: { heuristic: finding.heuristic, severity: finding.severity },
          });
        }
      },
    };
  },
});
