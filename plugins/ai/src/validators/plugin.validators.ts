import { z } from 'zod';

export const providerNameSchema = z.enum(['anthropic', 'openai', 'ollama', 'recorded']);
export const upstreamProviderNameSchema = z.enum(['anthropic', 'openai', 'ollama']);

export const aiPluginOptionsSchema = z.object({
  provider: providerNameSchema.default('anthropic'),
  model: z.string().optional(),
  recordings: z.string().optional(),
  record: z.boolean().optional(),
  upstream: upstreamProviderNameSchema.optional(),
  apiKey: z.string().optional(),
  baseUrl: z.string().optional(),
  cacheDir: z.string().nullable().optional(),
  cwd: z.string().optional(),
  runs: z.number().int().min(1).max(9).optional(),
  maxTokens: z.number().int().min(256).optional(),
});
