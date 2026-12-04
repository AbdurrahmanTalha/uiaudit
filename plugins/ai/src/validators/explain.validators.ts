import { z } from 'zod';

export const impactLevelSchema = z.enum(['low', 'medium', 'high']);

export const issueExplanationSchema = z.object({
  index: z.number().int().min(0),
  explanation: z.string(),
  impact: impactLevelSchema,
});

export const explainBatchSchema = z.object({
  items: z.array(issueExplanationSchema),
});
