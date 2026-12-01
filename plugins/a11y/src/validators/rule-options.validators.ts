import { z } from 'zod';
import { DEFAULT_MIN_TARGET_SIZE } from '../constants/target-size.constants.js';

export const axeRuleOptionsSchema = z.object({
  includeIncomplete: z.boolean().default(false),
});

export const targetSizeOptionsSchema = z.object({
  minSize: z.number().positive().default(DEFAULT_MIN_TARGET_SIZE),
  includeInlineLinks: z.boolean().default(false),
});
