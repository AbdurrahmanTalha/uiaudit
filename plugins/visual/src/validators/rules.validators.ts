import { z } from 'zod';

export const colorNearDuplicateOptionsSchema = z.object({
  threshold: z.number().positive().default(2.5),
  ignore: z.array(z.string()).default([]),
});

export const spacingOffScaleOptionsSchema = z.object({
  base: z.number().int().positive().optional(),
  allow: z.array(z.number()).default([1, 2]),
  properties: z.array(z.enum(['padding', 'margin', 'gap'])).default(['padding', 'margin', 'gap']),
});

export const typeScaleSprawlOptionsSchema = z.object({
  maxSizes: z.number().int().positive().default(8),
  maxFamilies: z.number().int().positive().default(3),
  minStep: z.number().positive().default(2),
});

export const componentDriftOptionsSchema = z.object({
  variantShare: z.number().min(0).max(1).default(0.3),
});

export const nearAlignmentOptionsSchema = z.object({
  min: z.number().nonnegative().default(1),
  max: z.number().positive().default(3),
});

export const siblingSpacingOptionsSchema = z.object({
  tolerance: z.number().nonnegative().default(1),
  minSiblings: z.number().int().min(3).default(3),
});
