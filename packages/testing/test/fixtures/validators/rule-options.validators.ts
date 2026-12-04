import { z } from 'zod';
import { PRIMARY_CLASS } from '../constants/index.js';

export const onePrimaryButtonOptionsSchema = z.object({
  max: z.number().int().min(1).default(1),
  className: z.string().default(PRIMARY_CLASS),
});

export const headingSummarySchema = z.object({
  verdict: z.enum(['clear', 'vague']),
  reason: z.string(),
});
