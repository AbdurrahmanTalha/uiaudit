import { z } from 'zod';

export const severitySchema = z.enum(['error', 'warning', 'info']);

export const boxSchema = z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() });

export const fixPatchSchema = z.object({
  selector: z.string(),
  op: z.enum(['set-attr', 'remove-attr', 'set-style', 'set-text', 'replace-outer']),
  name: z.string().optional(),
  value: z.string().optional(),
});

export const fixSchema = z.object({
  kind: z.enum(['suggestion', 'html']),
  text: z.string(),
  patch: fixPatchSchema.optional(),
});

export const rewriteSchema = z.object({ before: z.string(), after: z.string() });

export const issueLocationSchema = z.object({
  pageId: z.string().nullable(),
  url: z.string().nullable(),
  viewport: z.string().nullable(),
  pages: z.array(z.string()),
  nodeIds: z.array(z.string()),
  textIds: z.array(z.string()),
  selectors: z.array(z.string()),
  boxes: z.array(boxSchema),
  file: z.string().optional(),
});

export const issueSchema = z.object({
  ruleId: z.string(),
  category: z.string(),
  severity: severitySchema,
  message: z.string(),
  why: z.string(),
  location: issueLocationSchema,
  fix: fixSchema.optional(),
  rewrite: rewriteSchema.optional(),
  flow: z.string().optional(),
  source: z.enum(['rule', 'ai']),
  confidence: z.number().min(0).max(1),
  fingerprint: z.string(),
  data: z.record(z.unknown()).optional(),
});

export const lintResultPageSchema = z.object({
  pageId: z.string(),
  url: z.string(),
  viewport: z.string(),
  title: z.string(),
  screenshot: z.string(),
  file: z.string().optional(),
});

export const lintSummarySchema = z.object({
  errors: z.number().int(),
  warnings: z.number().int(),
  infos: z.number().int(),
  suppressed: z.number().int(),
  baselined: z.number().int(),
  staleSuppressions: z.number().int(),
  pages: z.number().int(),
  flows: z.number().int(),
  durationMs: z.number(),
});

export const lintResultRuleSchema = z.object({
  id: z.string(),
  severity: severitySchema,
  source: z.string(),
});

export const lintResultSchema = z.object({
  schemaVersion: z.literal(1),
  tool: z.object({ name: z.literal('uiaudit'), version: z.string() }),
  issues: z.array(issueSchema),
  pages: z.array(lintResultPageSchema),
  summary: lintSummarySchema,
  notices: z.array(z.string()),
  rules: z.array(lintResultRuleSchema),
});
