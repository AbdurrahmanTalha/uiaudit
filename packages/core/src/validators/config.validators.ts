import { z } from 'zod';

export const severityLevelSchema = z.enum(['error', 'warning', 'warn', 'info', 'off']);

export const ruleSettingSchema = z.union([
  severityLevelSchema,
  z.tuple([severityLevelSchema]),
  z.tuple([severityLevelSchema, z.record(z.unknown())]),
]);

export const ruleSettingsSchema = z.record(ruleSettingSchema);

export const viewportSpecSchema = z.union([
  z.enum(['mobile', 'tablet', 'desktop']),
  z.object({ name: z.string().min(1), width: z.number().positive(), height: z.number().positive() }),
]);

export const sourceConfigSchema = z.object({ use: z.string().min(1) }).passthrough();

export const loggedInCheckSchema = z.union([
  z.object({ selector: z.string() }),
  z.object({ urlExcludes: z.string() }),
  z.function(),
]);

export const authProfileSchema = z.object({
  loginUrl: z.string().optional(),
  loggedInCheck: loggedInCheckSchema,
  setup: z.function().optional(),
  storageStateEnv: z.string().optional(),
  maxAge: z.string().optional(),
  persistSessionStorage: z.boolean().optional(),
});

export const authConfigSchema = z.object({
  default: z.string().optional(),
  profiles: z.record(authProfileSchema),
});

export const pluginShapeSchema = z
  .object({
    name: z.string().min(1),
    apiVersion: z.number(),
    prefixes: z.array(z.string()),
  })
  .passthrough();

export const overrideConfigSchema = z.object({
  pages: z.array(z.string()).min(1),
  rules: ruleSettingsSchema,
});

export const ignoreConfigSchema = z.object({
  selector: z.string().optional(),
  pages: z.array(z.string()).optional(),
  rules: z.array(z.string()).optional(),
});

export const uiauditConfigSchema = z
  .object({
    context: z.string().optional(),
    baseUrl: z.string().optional(),
    sources: z.array(sourceConfigSchema).optional(),
    viewports: z.array(viewportSpecSchema).optional(),
    auth: authConfigSchema.optional(),
    plugins: z.array(pluginShapeSchema).optional(),
    extends: z.array(z.string()).optional(),
    rules: ruleSettingsSchema.optional(),
    overrides: z.array(overrideConfigSchema).optional(),
    ignore: z.array(ignoreConfigSchema).optional(),
    settings: z.record(z.record(z.unknown())).optional(),
    baseline: z.string().optional(),
    cacheDir: z.string().optional(),
    maxWarnings: z.number().int().min(0).optional(),
    ai: z.object({ severityCeiling: z.enum(['error', 'warning', 'info']).optional() }).optional(),
    capture: z
      .object({
        concurrency: z.number().int().positive().optional(),
        timeoutMs: z.number().int().positive().optional(),
        screenshots: z.boolean().optional(),
        states: z.boolean().optional(),
      })
      .optional(),
  })
  .strict();
