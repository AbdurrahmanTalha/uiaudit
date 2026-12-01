import type { z } from 'zod';
import type { baselineFileSchema } from '../validators/baseline.validators.js';

export type TBaselineFile = z.infer<typeof baselineFileSchema>;
