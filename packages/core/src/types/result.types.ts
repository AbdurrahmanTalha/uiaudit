import type { z } from 'zod';
import type { lintResultSchema } from '../validators/result.validators.js';

export type TLintResultShape = z.infer<typeof lintResultSchema>;
