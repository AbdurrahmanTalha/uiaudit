import type { z } from 'zod';
import type {
  filesSourceOptionsSchema,
  flowDefSchema,
  flowsSourceOptionsSchema,
  pageDefSchema,
  urlEntrySchema,
  urlsSourceOptionsSchema,
} from '../validators/source.validators';

export type TUrlEntry = z.infer<typeof urlEntrySchema>;
export type TUrlsSourceOptions = z.infer<typeof urlsSourceOptionsSchema>;
export type TFilesSourceOptions = z.infer<typeof filesSourceOptionsSchema>;
export type TFlowsSourceOptions = z.infer<typeof flowsSourceOptionsSchema>;
export type TPageDef = z.infer<typeof pageDefSchema>;
export type TPageDefInput = z.input<typeof pageDefSchema>;
export type TFlowDef = z.infer<typeof flowDefSchema>;
