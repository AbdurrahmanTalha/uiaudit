import { z } from 'zod';

export const longTextOptionsSchema = z.object({ maxWords: z.number().int().positive().default(5) });
