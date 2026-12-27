import { z } from 'zod';

export const pageHashesFileSchema = z.object({
  schemaVersion: z.literal(2),
  pages: z.record(z.string()),
});
