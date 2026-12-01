import { z } from 'zod';

export const conceptConfirmationSchema = z.object({
  sameConcept: z.boolean(),
  groups: z.array(z.array(z.string())).default([]),
  canonical: z.string().optional(),
  reason: z.string().default(''),
});
