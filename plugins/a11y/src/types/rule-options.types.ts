import type { z } from 'zod';
import type { axeRuleOptionsSchema, targetSizeOptionsSchema } from '../validators/index';

export type TAxeRuleOptions = z.infer<typeof axeRuleOptionsSchema>;
export type TTargetSizeOptions = z.infer<typeof targetSizeOptionsSchema>;
