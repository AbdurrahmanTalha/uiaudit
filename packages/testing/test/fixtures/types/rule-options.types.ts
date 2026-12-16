import type { z } from 'zod';
import type { onePrimaryButtonOptionsSchema } from '../validators/index';

export type TOnePrimaryButtonOptions = z.infer<typeof onePrimaryButtonOptionsSchema>;
export type TLinkCounts = Record<string, number>;
