import type { z } from 'zod';
import type { baselineFileSchema } from '../validators/baseline.validators';

export type TBaselineFile = z.infer<typeof baselineFileSchema>;
