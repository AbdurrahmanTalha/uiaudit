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
});
