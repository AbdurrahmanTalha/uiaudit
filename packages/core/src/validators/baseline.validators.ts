import { z } from 'zod';

export const baselineFileSchema = z.object({
  schemaVersion: z.literal(1),
  fingerprints: z.array(z.string()),
});
