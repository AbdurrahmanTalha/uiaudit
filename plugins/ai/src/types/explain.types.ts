import type { z } from 'zod';
import type { explainBatchSchema, impactLevelSchema, issueExplanationSchema } from '../validators/index.js';

export type TImpactLevel = z.infer<typeof impactLevelSchema>;
export type TIssueExplanation = z.infer<typeof issueExplanationSchema>;
export type TExplainBatch = z.infer<typeof explainBatchSchema>;

export interface IAiExplainOptions {
  batchSize?: number;
}

export interface IRankedExplanation {
  issueIndex: number;
  explanation: string;
  impact: TImpactLevel;
}
