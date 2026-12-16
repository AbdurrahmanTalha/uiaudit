import { z } from 'zod';

export const tokensSettingsSchema = z.object({
  file: z.string().optional(),
  cwd: z.string().optional(),
  tokens: z.record(z.unknown()).optional(),
});
