import { z } from 'zod';

export const recordingEntrySchema = z.object({
  key: z.string().optional(),
  match: z.union([z.string(), z.array(z.string())]).optional(),
  run: z.number().int().min(0).optional(),
  response: z.string(),
  raw: z.unknown().optional(),
});

export const recordingFileSchema = z.object({
  version: z.literal(1).default(1),
  model: z.string().optional(),
  entries: z.array(recordingEntrySchema).default([]),
});
