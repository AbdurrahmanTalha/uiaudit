import { z } from 'zod';

export const pageDefSchema = z.object({
  id: z.string(),
  url: z.string().min(1),
  purpose: z.string().optional(),
  primaryAction: z.string().optional(),
  arrivesFrom: z.array(z.string()).default([]),
  mustShow: z.array(z.string()).default([]),
  do: z.array(z.string()).default([]),
  profile: z.string().nullable().optional(),
  waitFor: z.string().optional(),
});

export const flowStepDefSchema = z.object({
  page: z.string(),
  do: z.array(z.string()).default([]),
});

export const flowDefSchema = z.object({
  name: z.string(),
  goal: z.string().default(''),
  profile: z.string().nullable().optional(),
  start: z.string().optional(),
  steps: z.array(flowStepDefSchema).min(1),
});

export const urlEntrySchema = z.union([z.string().min(1), pageDefSchema.partial({ id: true })]);

export const urlsSourceOptionsSchema = z
  .object({
    urls: z.array(urlEntrySchema),
  })
  .strict();

export const filesSourceOptionsSchema = z.object({
  include: z.array(z.string()).default(['**/*.html']),
  exclude: z.array(z.string()).default(['**/node_modules/**', '**/.uiaudit/**']),
});

export const flowsSourceOptionsSchema = z
  .object({
    flows: z.array(flowDefSchema),
    only: z.array(z.string()).optional(),
  })
  .strict();
