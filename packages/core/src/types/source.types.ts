import type { z } from 'zod';
import type {
  filesSourceOptionsSchema,
  flowsSourceOptionsSchema,
  urlEntrySchema,
  urlsSourceOptionsSchema,
} from '../validators/source.validators.js';

export type TUrlEntry = z.infer<typeof urlEntrySchema>;
export type TUrlsSourceOptions = z.infer<typeof urlsSourceOptionsSchema>;
export type TFilesSourceOptions = z.infer<typeof filesSourceOptionsSchema>;
export type TFlowsSourceOptions = z.infer<typeof flowsSourceOptionsSchema>;
