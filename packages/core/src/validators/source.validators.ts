import { z } from 'zod';

export const urlEntrySchema = z.union([
  z.string().min(1),
  z.object({
    id: z.string().optional(),
    url: z.string().min(1),
    profile: z.string().nullable().optional(),
    waitFor: z.string().optional(),
    do: z.array(z.string()).optional(),
  }),
]);

export const urlsSourceOptionsSchema = z.object({
  urls: z.array(urlEntrySchema).default([]),
  fromContext: z.boolean().default(false),
});

export const filesSourceOptionsSchema = z.object({
  include: z.array(z.string()).default(['**/*.html']),
  exclude: z.array(z.string()).default(['**/node_modules/**', '**/.uiaudit/**']),
});

export const flowsSourceOptionsSchema = z.object({
  only: z.array(z.string()).optional(),
});
