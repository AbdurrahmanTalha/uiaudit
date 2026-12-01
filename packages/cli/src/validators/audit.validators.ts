import { z } from 'zod';

export const pageHashesFileSchema = z.object({
  schemaVersion: z.literal(1),
  pages: z.record(z.string()),
});
