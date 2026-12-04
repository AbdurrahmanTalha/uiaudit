import { z } from 'zod';

export const durationSchema = z.string().regex(/^\d+(?:\.\d+)?\s*(ms|s|m|h|d|w)$/);

export const sessionFileSchema = z
  .object({
    cookies: z.array(z.record(z.unknown())),
    origins: z.array(z.record(z.unknown())),
    sessionStorage: z.record(z.record(z.string())).optional(),
  })
  .passthrough();
