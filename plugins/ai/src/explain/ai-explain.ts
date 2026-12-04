import type { IIssue, ILintResult, ILlmService } from '@uiaudit/core';
import { DEFAULT_EXPLAIN_BATCH_SIZE, EXPLAIN_PROMPT, IMPACT_ORDER, SEVERITY_ORDER } from '../constants/index.js';
import type { IAiExplainOptions, IRankedExplanation, TExplainBatch, TIssueExplanation } from '../types/index.js';
import { explainBatchSchema } from '../validators/index.js';

const chunk = <T>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, index * size + size));

const issueLine = (issue: IIssue, index: number): string =>
  `${index}. [${issue.severity}] ${issue.ruleId}: ${issue.message}${issue.why ? ` (why: ${issue.why})` : ''}${issue.location.pageId ? ` on page ${issue.location.pageId}` : ''}`;

const explanationKeys = (value: unknown): string[] => (value as TExplainBatch).items.map((item) => `${item.index}:${item.impact}`);

const explainBatch = async (llm: ILlmService, issues: IIssue[], offset: number): Promise<IRankedExplanation[]> => {
  const lines = issues.map((issue, position) => issueLine(issue, offset + position));
  const result = await llm.structured(explainBatchSchema, {
    prompt: `${EXPLAIN_PROMPT}\n\n${lines.join('\n')}`,
    agreementKeys: explanationKeys,
    cacheKey: `explain:${lines.join('|')}`,
  });
  const inRange = (item: TIssueExplanation) => item.index >= offset && item.index < offset + issues.length;
  return result.value.items.filter(inRange).map((item) => ({ issueIndex: item.index, explanation: item.explanation, impact: item.impact }));
};

const firstPerIssue = (explanations: IRankedExplanation[]): Map<number, IRankedExplanation> => {
  const byIssue = new Map<number, IRankedExplanation>();
  for (const explanation of explanations) if (!byIssue.has(explanation.issueIndex)) byIssue.set(explanation.issueIndex, explanation);
  return byIssue;
};

const rankOrder = (issues: IIssue[], byIssue: Map<number, IRankedExplanation>): number[] =>
  [...byIssue.keys()].sort((a, b) => {
    const impact = IMPACT_ORDER[byIssue.get(a)!.impact] - IMPACT_ORDER[byIssue.get(b)!.impact];
    if (impact !== 0) return impact;
    return (SEVERITY_ORDER[issues[a]!.severity] ?? 0) - (SEVERITY_ORDER[issues[b]!.severity] ?? 0) || a - b;
  });

const withExplanation = (issue: IIssue, explanation: IRankedExplanation, rank: number): IIssue => ({
  ...issue,
  data: { ...(issue.data ?? {}), aiExplanation: explanation.explanation, aiImpact: explanation.impact, aiImpactRank: rank },
});

export const aiExplain = async (result: ILintResult, llm: ILlmService, options: IAiExplainOptions = {}): Promise<ILintResult> => {
  const size = options.batchSize ?? DEFAULT_EXPLAIN_BATCH_SIZE;
  const batches = chunk(result.issues, size);
  const explanations = (await Promise.all(batches.map((batch, index) => explainBatch(llm, batch, index * size)))).flat();
  const byIssue = firstPerIssue(explanations);
  const ranks = new Map(rankOrder(result.issues, byIssue).map((issueIndex, position) => [issueIndex, position + 1]));
  const issues = result.issues.map((issue, index) => {
    const explanation = byIssue.get(index);
    return explanation ? withExplanation(issue, explanation, ranks.get(index) ?? 0) : issue;
  });
  return { ...result, issues };
};
