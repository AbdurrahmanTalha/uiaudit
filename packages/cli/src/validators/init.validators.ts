import { z } from 'zod';

export const llmContextDraftSchema = z.object({
  product: z.object({ name: z.string(), purpose: z.string(), domain: z.string() }),
  audience: z.object({ who: z.string(), readingLevel: z.number() }),
  pages: z.array(z.object({ id: z.string(), purpose: z.string().optional(), primaryAction: z.string().optional() })),
});
