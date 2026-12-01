import type { z } from 'zod';
import type { headingSummarySchema, onePrimaryButtonOptionsSchema } from '../validators/index.js';

export type TOnePrimaryButtonOptions = z.infer<typeof onePrimaryButtonOptionsSchema>;
export type THeadingSummary = z.infer<typeof headingSummarySchema>;
export type TLinkCounts = Record<string, number>;
