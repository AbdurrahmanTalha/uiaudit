import type { z } from 'zod';
import type {
  brokenStepOptionsSchema,
  cursorOptionsSchema,
  inconsistentHoverOptionsSchema,
  labelContinuityOptionsSchema,
  missingFocusOptionsSchema,
  navPositionShiftOptionsSchema,
  primaryActionOptionsSchema,
} from '../validators/index.js';

export type TMissingFocusOptions = z.infer<typeof missingFocusOptionsSchema>;
export type TInconsistentHoverOptions = z.infer<typeof inconsistentHoverOptionsSchema>;
export type TCursorOptions = z.infer<typeof cursorOptionsSchema>;
export type TNavPositionShiftOptions = z.infer<typeof navPositionShiftOptionsSchema>;
export type TPrimaryActionOptions = z.infer<typeof primaryActionOptionsSchema>;
export type TBrokenStepOptions = z.infer<typeof brokenStepOptionsSchema>;
export type TLabelContinuityOptions = z.infer<typeof labelContinuityOptionsSchema>;
