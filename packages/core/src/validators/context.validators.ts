import { z } from 'zod';

export const abbreviationPolicySchema = z.enum(['never', 'define-first', 'allowed']);

export const glossaryEntrySchema = z.object({
  term: z.string(),
  avoid: z.array(z.string()).default([]),
  short: z.string().optional(),
  abbreviation: z.string().optional(),
  abbreviationPolicy: abbreviationPolicySchema.default('define-first'),
});

export const lockedRuleSchema = z.union([z.object({ selector: z.string() }), z.object({ pattern: z.string() })]);

export const pageDefSchema = z.object({
  id: z.string(),
  url: z.string(),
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

export const productContextSchema = z.object({
  product: z
    .object({
      name: z.string().default(''),
      purpose: z.string().default(''),
      domain: z.string().default(''),
    })
    .default({}),
  audience: z
    .object({
      who: z.string().default(''),
      readingLevel: z.number().default(8),
      locale: z.string().default('en'),
    })
    .default({}),
  voice: z
    .object({
      tone: z.string().default(''),
      rules: z.array(z.string()).default([]),
    })
    .default({}),
  glossary: z.array(glossaryEntrySchema).default([]),
  distinct: z.array(z.array(z.string()).min(2)).default([]),
  locked: z.array(lockedRuleSchema).default([]),
  references: z.array(z.string()).default([]),
  baseUrl: z.string().optional(),
  pages: z.array(pageDefSchema).default([]),
  flows: z.array(flowDefSchema).default([]),
});
